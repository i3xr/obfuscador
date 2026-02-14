const crypto = require("crypto");

function rName(n = 8) {
  const a = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < n; i++) s += a[(Math.random() * a.length) | 0];
  return s;
}

function rInt(min, max) {
  return (Math.random() * (max - min + 1) + min) | 0;
}

function junkExpr() {
  const a = rInt(1000, 999999);
  const b = rInt(1000, 999999);
  const c = rInt(2, 255);
  const t = [
    `Math.imul(${a}, ${b}) & ${c}`,
    `(${a} ^ ${b}) % ${c}`,
    `(${a} + ${b}) >>> ${rInt(1, 6)}`,
    `(${a} & ${b}) ^ (${b} >>> ${rInt(1, 4)})`,
    `(${a} | ${b}) & ${c}`
  ];
  return t[rInt(0, t.length - 1)];
}

function aesGcmEncrypt(text, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  let enc = cipher.update(text, "utf8", "base64");
  enc += cipher.final("base64");

  const tag = cipher.getAuthTag().toString("base64");

  return {
    iv: iv.toString("base64"),
    data: enc,
    tag
  };
}

function splitShuffle(str, chunkSize) {
  const parts = [];
  for (let i = 0; i < str.length; i += chunkSize) {
    parts.push(str.slice(i, i + chunkSize));
  }

  const idx = parts.map((_, i) => i);

  for (let i = idx.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }

  const shuffled = idx.map(i => parts[i]);

  return { shuffled, idx };
}

function padLines(min = 3, max = 7) {
  const n = rInt(min, max);
  let out = "";
  for (let i = 0; i < n; i++) {
    out += `    ${rName()} = ${junkExpr()};\n`;
  }
  return out;
}

function pack(source) {
  const key = crypto.randomBytes(32);
  const encrypted = aesGcmEncrypt(source, key);

  const chunkSizeData = rInt(10, 18);
  const chunkSizeIv = rInt(6, 10);
  const chunkSizeTag = rInt(8, 12);

  const dataSplit = splitShuffle(encrypted.data, chunkSizeData);
  const ivSplit = splitShuffle(encrypted.iv, chunkSizeIv);
  const tagSplit = splitShuffle(encrypted.tag, chunkSizeTag);

  const vCrypto = rName();
  const vKey = rName();
  const vJoin = rName();
  const vDec = rName();
  const vData = rName();
  const vIv = rName();
  const vTag = rName();
  const vOut = rName();
  const vTmp = rName();
  const vW = rName();
  const vX = rName();

  const arrData = JSON.stringify(dataSplit.shuffled);
  const arrIv = JSON.stringify(ivSplit.shuffled);
  const arrTag = JSON.stringify(tagSplit.shuffled);

  const idxData = JSON.stringify(dataSplit.idx);
  const idxIv = JSON.stringify(ivSplit.idx);
  const idxTag = JSON.stringify(tagSplit.idx);

  return `(function(){\n` +
    `  const ${vCrypto}=require("crypto");\n` +
    `  let ${rName()}=${junkExpr()};\n` +
    `  let ${rName()}=${junkExpr()};\n\n` +

    `  const ${vData}=${arrData};\n` +
    `  const ${vIv}=${arrIv};\n` +
    `  const ${vTag}=${arrTag};\n\n` +

    `  const ${rName()}=${idxData};\n` +
    `  const ${rName()}=${idxIv};\n` +
    `  const ${rName()}=${idxTag};\n\n` +

    `  function ${vJoin}(a,i){\n` +
    `    let r=new Array(i.length);\n` +
    `    for(let k=0;k<i.length;k++){\n` +
    `      r[i[k]]=a[k];\n` +
    `      if((k&3)===1){${junkExpr()};}\n` +
    `    }\n` +
    `    return r.join("");\n` +
    `  }\n\n` +

    `  function ${vDec}(d,iv,tag){\n` +
    `    const ${vKey}=Buffer.from("${key.toString("base64")}","base64");\n` +
    `    const ${vW}=Buffer.from(iv,"base64");\n` +
    `    const ${vX}=Buffer.from(tag,"base64");\n` +
    `    const c=${vCrypto}.createDecipheriv("aes-256-gcm",${vKey},${vW});\n` +
    `    c.setAuthTag(${vX});\n` +
    `    let o=c.update(d,"base64","utf8");\n` +
    `    o+=c.final("utf8");\n` +
    `    return o;\n` +
    `  }\n\n` +

    `  function ${vTmp}(s){\n` +
    padLines() +
    `    return s;\n` +
    `  }\n\n` +

    `  const iv=${vJoin}(${vIv},${idxIv});\n` +
    `  const tag=${vJoin}(${vTag},${idxTag});\n` +
    `  const data=${vJoin}(${vData},${idxData});\n\n` +

    `  let ${vOut}=${vDec}(data,iv,tag);\n` +
    `  ${vOut}=${vTmp}(${vOut});\n\n` +

    `  (0,eval)(${vOut});\n` +
    `})();`;
}

module.exports = { pack };

/* ======= demo ======= */
if (require.main === module) {
  const src = `
const os = require("os");
console.log("running on:", os.platform());
console.log("secure payload executed");
`;

  console.log(pack(src));
    }
