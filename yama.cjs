'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const versions = new Map(Object.entries({
    "f7d30ded91a2790a409a59eec37520f3d229dd843b4b0e2838ec2f42a34381ca": "Steam",
    "770fdf10699f6267d0a3255826dd5df41873d8a887a4d8cc64938ce192f2b1e1": "v02",
    "7ffd6b9f1cd0466cf00ff83054f29fd53f839ad96eeeffc166893db9b58540ed": "v03"
}));
const expected = '03adf166b9f2317887140a0cf82a8359bfb249e5e9013f4662bc33987fe5ea8f';
const CHUNK = 4 * 1024 * 1024;

// Dosyayı belleğe bütünüyle almadan SHA-256 hesaplar.
function digest(fd) {
    const hash = createHash('sha256'), buf = Buffer.alloc(CHUNK);
    for(let pos = 0;;){
        const n = fs.readSync(fd, buf, 0, CHUNK, pos);
        if (!n) return hash.digest('hex');
        hash.update(buf.subarray(0, n));
        pos += n;
    }
}
function patch(fd, source, target) {
    function read(p, n) {
        let b = Buffer.alloc(n);
        assert.equal(fs.readSync(fd, b, 0, n, p), n);
        return b;
    }

    // UnityFS içindeki bağımsız LZ4 bloklarını açar.
    function unpack(b, n) {
        let a = Buffer.alloc(n), i = 0, j = 0;
        function len(l) {
            if (l == 15) {
                let v;
                do {
                    l += v = b[i++];
                }while (v == 255)
            }
            return l;
        }
        while(i < b.length){
            let t = b[i++], l = len(t >> 4);
            b.copy(a, j, i, i + l);
            i += l;
            j += l;
            if (i >= b.length) break;
            let d = b.readUInt16LE(i);
            i += 2;
            l = len(t & 15) + 4;
            for(let k = 0; k < l; k++, j++)a[j] = a[j - d];
        }
        if (j != n) throw Error(j + ' ' + n);
        return a;
    }

    // Blok dizinini ve gömülü dosyaların mantıksal konumlarını okur.
    let head = read(0, 64), m0 = head.readUInt32BE(37), h = unpack(read(64, m0), head.readUInt32BE(41)), p = 16, u = 0, c = 64 + Math.ceil(m0 / 16) * 16, blocks = [], files = [];
    for(let i = h.readUInt32BE(p); i--;){
        p += 10;
        let n = h.readUInt32BE(p - 6), m = h.readUInt32BE(p - 2);
        blocks.push({
            u,
            c,
            n,
            m
        });
        u += n;
        c += m;
    }
    p += 4;
    let count = h.readUInt32BE(p);
    p += 4;
    for(let i = 0; i < count; i++){
        let start = Number(h.readBigUInt64BE(p)), size = Number(h.readBigUInt64BE(p + 8));
        p += 20;
        let end = h.indexOf(0, p), name = h.toString('utf8', p, end);
        p = end + 1;
        files.push({
            name,
            start,
            size
        });
    }

    // Değişen blokları yeniden paketler. En son eşleşme konumunu saklar.
    function compress(buf) {
        let out = Buffer.alloc(buf.length * 2), k = 0, dict = new Map(), last = 0;
        function ext(v) {
            while(v >= 255){
                out[k++] = 255;
                v -= 255;
            }
            if (v >= 0) out[k++] = v;
        }
        function emit(i, m = 0, d = 0) {
            let n = i - last;
            out[k++] = Math.min(n, 15) << 4 | Math.min(15, Math.max(0, m - 4));
            ext(n - 15);
            buf.copy(out, k, last, i);
            k += n;
            if (m) {
                out.writeUInt16LE(d, k);
                k += 2;
                ext(m - 19);
            }
            last = i + m;
        }
        for(let j = 0; j <= buf.length - 12;){
            let a = buf.readUInt32LE(j), q = dict.get(a);
            dict.set(a, j);
            if (q == null || j - q > 65535) {
                j++;
                continue;
            }
            let m = 4;
            while(j + m < buf.length - 5 && buf[q + m] == buf[j + m])m++;
            emit(j, m, j - q);
            j += m;
        }
        emit(buf.length);
        return out.subarray(0, k);
    }

    // Açılmış arşivde istenen bayt aralığını okur.
    function get(start, size) {
        let b = Buffer.alloc(size);
        for (let x of blocks){
            if (x.u >= start + size) break;
            if (x.u + x.n <= start) continue;
            let a = read(x.c, x.m);
            if (x.m != x.n) a = unpack(a, x.n);
            a.copy(b, Math.max(0, x.u - start), Math.max(0, start - x.u));
        }
        return b;
    }
    const S = 131072;
    let replacement = new Map(), rawBlock = -1, newtable = [];

    // Değişikliğin iki yanını korur ve büyümeyi tam bloklara yuvarlar.
    function span(start, oldLen, data) {
        let lo = Math.floor(start / S), hi = Math.ceil((start + oldLen) / S);
        let padLen = (S - (data.length - oldLen) % S) % S;
        let payload = Buffer.concat([
            get(lo * S, start - lo * S),
            data,
            Buffer.alloc(padLen),
            get(start + oldLen, hi * S - start - oldLen)
        ]);

        // İki dosya aynı bloğu paylaşıyorsa önceki eklemeyi korur.
        const prev = replacement.get(lo);
        if (prev) {
            assert(prev.hi === lo + 1 && prev.payload.length >= S);
            const offset = start - lo * S;
            payload = Buffer.concat([
                prev.payload.subarray(0, prev.payload.length - S + offset),
                payload.subarray(offset)
            ]);
        }
        assert(payload.length % S === 0);
        replacement.set(lo, {
            hi,
            payload
        });
        return data.length - oldLen + padLen;
    }

    // Her yazı tipi grubu için dosya sırası, glif tabloları, doku konumu, ilk kimlik ve nesne aralığı.
    let grow = new Map();
    for (let [ix, vs, tex, baseID, first, end] of [
        [
            3,
            [
                15284000,
                18533320,
                18541464,
                18549136,
                18556824,
                18564488,
                18572144,
                18604460,
                18612160
            ],
            7116,
            81,
            114444,
            172884
        ],
        [
            7,
            [
                34815392,
                34830644
            ],
            20284,
            364,
            244108,
            325468
        ],
        [
            10,
            [
                101852800
            ],
            29968,
            568,
            453160,
            554176
        ]
    ]){
        if (ix === 3 && source === 'v03') continue;
        const resIndex = ix === 3 ? 5 : ix + 1;
        let f = files[ix], b = get(f.start, f.size);
        let res = files[resIndex], meta = b.readUInt32BE(36), extra = [], extraLen = 0, edits = [], maps = {};
        let pad = 128;
        for (let v of vs){
            let n = b.readUInt32LE(v - 4), id = b.readUInt32LE(v - 12), w = b.readFloatLE(v - 24), H = b.readFloatLE(v - 20), P = b.readFloatLE(v - 28);
            let a = b.readUInt32LE(tex + (id - baseID) * 24) + meta;
            let d = a + 4 + (b.readUInt32LE(a) + 3 & ~3) + 4;
            let g = {}, lst = [];
            for(let i = 0; i < n; i++){
                let r = b.subarray(v + 36 * i, v + 36 * i + 36), ch = String.fromCharCode(r.readUInt32LE(0));
                g[ch] = [
                    ...Array(8)
                ].map((_, j)=>r.readFloatLE(4 + 4 * j));
                lst.push(r);
            }
            assert.equal(b.readUInt32LE(v - 88), n);
            if (!maps[id]) {
                assert.equal(b.readUInt32LE(d), w);
                assert.equal(b.readUInt32LE(d + 4), H);
                assert.equal(b.readUInt32LE(d + 96), w * H);
                let old = get(res.start + b.readUInt32LE(d + 88), w * H), tex = Buffer.concat([
                    Buffer.alloc(w * pad),
                    old
                ]);

                // SDF dokusunda Y ekseni terstir. Yeni işaretleri yerel gliflerden üretir.
                const pix = (x, y)=>old[(H - 1 - Math.round(y)) * w + Math.round(x)] || 0;
                let X = P + 3, Y = H + P + 4, arr = [];
                for (let [ch, base] of [
                    [
                        'Ğ',
                        'G'
                    ],
                    [
                        'ğ',
                        'g'
                    ],
                    [
                        'İ',
                        'I'
                    ],
                    [
                        'ı',
                        'i'
                    ],
                    [
                        'Ş',
                        'S'
                    ],
                    [
                        'ş',
                        's'
                    ]
                ]){
                    let [x, y, W, L, bx, by, advance, scale] = g[base], cap = g.I[3], upper = g.i[3] >= cap * .97 && g.s[3] >= cap * .95;
                    let top = 0, bot = 0, cut = 0;
                    let ced = g[base == 's' ? 'ç' : 'Ç'], srcC = g[base == 's' ? 'c' : 'C'];
                    if (ch == 'İ' || ch == 'ğ' || ch == 'Ğ') top = Math.max(4, Math.round(cap * .235));
                    if (ch == 'ş' || ch == 'Ş') bot = Math.round(ced[3] - srcC[3]);
                    if (ch == 'ı' && !upper) cut = Math.max(0, Math.round(by - g.x[5]));
                    if (ch == 'ı' && upper) {
                        [x, y, W, L, bx, by, advance, scale] = g.I;
                    }
                    let hh = L + top + bot - cut, zz = Buffer.alloc(36);
                    zz.writeUInt32LE(ch.charCodeAt(0));
                    [
                        X,
                        Y,
                        W,
                        hh,
                        bx,
                        by + top - cut,
                        advance,
                        scale
                    ].forEach((t, i)=>zz.writeFloatLE(t, 4 + 4 * i));
                    assert(X + W + P < w && Y + hh + P < H + pad && hh > 0);
                    for(let yy = -P; yy < Math.ceil(hh) + P; yy++)for(let xx = -P; xx < Math.ceil(W) + P; xx++){
                        let dx = xx + .5 - W / 2, dy = yy + .5, val = pix(x + xx, y + yy - top + cut);
                        let field = (dist)=>Math.max(0, Math.min(255, Math.round(128 + dist * 127 / (P + 1))));
                        if (cut > 0) val = Math.min(val, field(dy));
                        if (top > 0) {
                            if (yy < top - P) val = 0;
                            let cy = top * .34, rad = Math.max(1, Math.min(top * .32, cap * .075));
                            if (ch == 'İ') val = Math.max(val, field(rad - Math.hypot(dx, dy - cy)));
                            else {
                                let rx = Math.min(W * .35, cap * .17), ry = top * .48, stroke = Math.max(.58, top * .16);
                                let dist = 1e9;
                                for(let j = 0; j <= 32; j++){
                                    let ang = Math.PI * j / 32;
                                    dist = Math.min(dist, Math.hypot(dx - rx * Math.cos(ang), dy - top * .17 - ry * Math.sin(ang)));
                                }
                                val = Math.max(val, field(stroke - dist));
                            }
                        }
                        if (bot > 0 && dy > L - 1) {
                            let u = ced[0] + (ced[2] - W) / 2 + xx, r = ced[1] + ced[3] - bot + (yy - L);
                            let z = pix(u, r);
                            if (dy > L + bot + P - 1) z = 0;
                            if (dy > L + 1) val = z;
                            else val = Math.max(val, z);
                        }
                        tex[(H + pad - 1 - Y - yy) * w + X + xx] = val;
                    }
                    arr.push(zz);
                    X += Math.ceil(W) + 2 * P + 5;
                }
                maps[id] = arr;
                b.writeUInt32LE(H + pad, d + 4);
                b.writeUInt32LE(tex.length, d + 8);
                b.writeUInt32LE(res.size + extraLen, d + 88);
                b.writeUInt32LE(tex.length, d + 96);
                extra.push(tex);
                extraLen += tex.length;
            }
            b.writeFloatLE(H + pad, v - 20);
            b.writeUInt32LE(n + 6, v - 4);
            b.writeUInt32LE(n + 6, v - 88);
            let all = lst.concat(maps[id]).sort((a, b)=>a.readUInt32LE(0) - b.readUInt32LE(0));
            edits.push({
                v,
                end: v + 36 * n,
                data: Buffer.concat(all)
            });
        }
        let chunks = [], last = 0;
        for (let e of edits){
            chunks.push(b.subarray(last, e.v), e.data);
            last = e.end;
        }
        chunks.push(b.subarray(last));
        let asset = Buffer.concat(chunks), delta = asset.length - b.length;
        asset.writeBigUInt64BE(BigInt(asset.length), 24);
        let seen = 0;
        for(let a = first; a < end; a += 24){
            let from = b.readUInt32LE(a) + meta, sz = b.readUInt32LE(a + 8);
            let shift = edits.filter((e)=>e.end <= from).length * 216;
            if (edits.some((e)=>e.v >= from && e.end <= from + sz)) {
                asset.writeUInt32LE(sz + 216, a + 8);
                seen++;
            }
            asset.writeUInt32LE(from + shift - meta, a);
        }
        assert.equal(seen, vs.length);
        assert.equal(asset.readUInt32LE(end - 24) + meta + asset.readUInt32LE(end - 16), asset.length);
        if (ix !== 3) span(f.start, 1800000, asset.subarray(0, 1800000));
        let t = ix === 3 ? 0 : vs[0] - 1000;
        let growAsset = span(f.start + t, f.size - t, asset.subarray(t));
        let growRes = span(res.start + res.size, 0, Buffer.concat(extra));
        grow.set(ix, [
            delta,
            growAsset
        ]);
        grow.set(resIndex, [
            extraLen,
            growRes
        ]);
    }
    {

        // I2Languages tablosunda yalnızca birinci dil alanını değiştirir.
        let f = files.find((x)=>x.name == 'resources.assets'), b = get(f.start, f.size), o = b.indexOf('I2Languages');
        let pos = o + 24;
        function num() {
            pos += 4;
            return b.readUInt32LE(pos - 4);
        }
        function str() {
            let n = num(), s = b.toString('utf8', pos, pos + n);
            pos += n + 3 & ~3;
            return s;
        }
        let rows = [];
        for(let n = num(); n--;){
            str();
            num();
            const languages = num();
            assert.equal(languages, 11);
            let from = pos, en = str();
            for(let j = 1; j < languages; j++)str();
            let flags = num();
            pos += flags + 3 & ~3;
            let more = num();
            for(let j = 0; j < more; j++)str();
            rows.push({
                en,
                from
            });
        }
        const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'turkce.json'), 'utf8'));
        assert.equal(rows.length, 6286);
        assert.equal(Object.keys(T).length, 4734);
        let last = 0, parts = [];
        for (let [i, r] of rows.entries()){
            if (!Object.hasOwn(T, i)) continue;
            assert.equal(typeof T[i], "string");
            let v = Buffer.from(T[i]), len = Buffer.alloc(4);
            len.writeUInt32LE(v.length);
            parts.push(b.subarray(last, r.from), len, v, Buffer.alloc(-v.length & 3));
            last = r.from + 4 + (Buffer.byteLength(r.en) + 3 & ~3);
        }

        // Nesne boyutunu günceller ve izleyen nesneleri 8 bayt hizasına taşır. Steam girdisinde önceki iki yamanın toplam dolgusunu korur.
        let objEnd = o - 32 + b.readUInt32LE(115488);
        parts.push(b.subarray(last, objEnd));
        let raw = Buffer.concat(parts), diff = raw.length - objEnd, delta = diff + (-diff & 7) + (source === "Steam" ? 8 : 0);
        let asset = Buffer.concat([
            raw,
            Buffer.alloc(delta - diff),
            b.subarray(objEnd)
        ]);
        asset.writeBigUInt64BE(BigInt(asset.length), 24);
        asset.writeUInt32LE(b.readUInt32LE(115488) + diff, 115488);
        for(let a = 115504; a < 132472; a += 24){
            let rel = b.readUInt32LE(a);
            assert(rel + 134560 >= objEnd && rel + 134560 + b.readUInt32LE(a + 8) <= b.length);
            asset.writeUInt32LE(rel + delta, a);
        }
        let ix = files.indexOf(f), room = files[ix + 1].start - f.start - f.size;
        assert(delta >= 0 && (source === "Steam" ? room === 0 : delta <= room));
        span(f.start, 134560, asset.subarray(0, 134560));
        if (source === 'Steam') {

            // İlk yamanın sıkıştırılmamış sınır bloğunu koruyarak aynı çıktıyı üretir.
            rawBlock = Math.floor(f.start / S) + 2;
            span(rawBlock * S, S, get(rawBlock * S, S));
            let inc = span(f.start + o, f.size - o, asset.subarray(o));
            grow.set(ix, [
                delta,
                inc
            ]);
        } else {
            span(f.start + o, f.size + delta - o, asset.subarray(o));
            grow.set(ix, [
                delta,
                0
            ]);
        }
    }

    // Dokunulmayan blokları doğrudan kopyalar. Yeni blokları açıp doğrular.
    let cursor = blocks[0].c, placements = [], total = 0;
    function add(v) {
        placements.push(v);
        total += Buffer.isBuffer(v) ? v.length : v.end - v.begin;
    }
    for(let i = 0; i < blocks.length;){
        if (!replacement.has(i)) {
            newtable.push(h.subarray(20 + i * 10, 30 + i * 10));
            i++;
            continue;
        }
        let { hi, payload } = replacement.get(i);
        add({
            begin: cursor,
            end: blocks[i].c
        });
        cursor = blocks[hi].c;
        let packed = [];
        for(let pos = 0; pos < payload.length; pos += S){
            let buf = payload.subarray(pos, pos + S), p = compress(buf), r = Buffer.alloc(10);
            if (i === rawBlock || p.length >= buf.length) p = buf;
            else {
                assert(unpack(p, S).equals(buf));
                r.writeUInt16BE(3, 8);
            }
            r.writeUInt32BE(S, 0);
            r.writeUInt32BE(p.length, 4);
            newtable.push(r);
            packed.push(p);
        }
        let data = Buffer.concat(packed);
        add(data);
        i = hi;
    }
    add({
        begin: cursor,
        end: c
    });

    // Gömülü dosyaların konumlarını ve UnityFS üst bilgisini yeniden yazar.
    let dir = Buffer.from(h.subarray(20 + blocks.length * 10)), dp = 4;
    let shift = 0;
    for (let [i, file] of files.entries()){
        let sz = file.size + (grow.get(i)?.[0] || 0);
        assert(Number(dir.readBigUInt64BE(dp)) == file.start);
        dir.writeBigUInt64BE(BigInt(file.start + shift), dp);
        dir.writeBigUInt64BE(BigInt(sz), dp + 8);
        shift += grow.get(i)?.[1] || 0;
        dp = dir.indexOf(0, dp + 20) + 1;
    }
    let idx = Buffer.concat([
        h.subarray(0, 20),
        ...newtable,
        dir
    ]);
    idx.writeUInt32BE(newtable.length, 16);
    let hi = compress(idx);
    assert(hi.length < idx.length && unpack(hi, idx.length).equals(idx));
    let header = Buffer.concat([
        head,
        hi,
        Buffer.alloc(-hi.length & 15)
    ]);
    header.writeUInt32BE(hi.length, 37);
    header.writeUInt32BE(idx.length, 41);
    header.writeBigUInt64BE(BigInt(total + header.length), 29);

    // Yalnızca yeni bir çıktı oluşturur. Kaynak salt okunur kalır.
    const out = fs.openSync(target, 'wx+');
    try {
        fs.writeFileSync(out, header);
        for (const item of placements){
            if (Buffer.isBuffer(item)) fs.writeFileSync(out, item);
            else for(let j = item.begin; j < item.end; j += CHUNK)fs.writeFileSync(out, read(j, Math.min(CHUNK, item.end - j)));
        }
        fs.fsyncSync(out);
        console.log('Çıktı doğrulanıyor…');
        assert.equal(digest(out), expected);
    } finally{
        fs.closeSync(out);
    }
}
function run() {
    if (process.argv.length !== 3) {
        console.log('Kullanım: node yama.cjs "Kona_Data veya data.unity3d yolu"');
        process.exitCode = 1;
        return;
    }
    const input = path.resolve(process.argv[2]);
    const file = fs.statSync(input).isDirectory() ? path.join(input, 'data.unity3d') : input;
    if (!fs.statSync(file).isFile()) throw Error();
    const fd = fs.openSync(file, 'r');
    try {
        console.log('Kaynak dosya doğrulanıyor…');
        const hash = digest(fd);
        if (hash === expected) {
            console.log('Bu dosyada Türkçe 1.0 zaten kurulu.');
            return;
        }
        const source = versions.get(hash);
        if (!source) {
            console.error('Desteklenmeyen dosya. Steam Windows 3.2.6 sürümünü kontrol edin.');
            process.exitCode = 1;
            return;
        }
        const output = path.join(__dirname, 'Turkce');
        if (!fs.existsSync(output)) fs.mkdirSync(output);
        if (!fs.lstatSync(output).isDirectory()) throw Error();
        const target = path.join(output, 'data.unity3d');
        if (fs.existsSync(target)) {
            console.error('Turkce klasöründeki mevcut çıktıyı başka bir yere taşıyın.');
            process.exitCode = 1;
            return;
        }
        console.log('Türkçe metinler ve yazı tipleri hazırlanıyor…');
        patch(fd, source, target);
        console.log('Doğrulama başarılı. Turkce/data.unity3d hazır. Kurulum için README.md dosyasına bakın.');
    } finally{
        fs.closeSync(fd);
    }
}
try {
    run();
} catch (e) {
    const errors = {
        ENOENT: 'Dosya bulunamadı. Girdi yolunu ve turkce.json dosyasını kontrol edin.',
        ENOSPC: 'Boş disk alanı yetersiz.',
        EACCES: 'Erişim reddedildi. Klasör izinlerini kontrol edin.',
        EEXIST: 'Mevcut dosyanın üzerine yazılmadı.'
    };
    console.error(errors[e.code] || 'İşlem veya doğrulama başarısız oldu. Yama dosyalarını ve boş disk alanını kontrol edin.');
    console.error('Oyun dosyasına yazılmadı. Tamamlanmamış çıktıyı kullanmayın.');
    process.exitCode = 1;
}
