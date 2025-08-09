
const fs = require('fs');
const path = require('path');



function absBig(n) { return n < 0n ? -n : n; }
function gcdBig(a, b) {
  a = absBig(a); b = absBig(b);
  while (b !== 0n) {
    let t = a % b;
    a = b;
    b = t;
  }
  return a;
}

class Fraction {
  constructor(num, den = 1n) {
    if (den === 0n) throw new Error("Zero denominator");
    if (den < 0n) { num = -num; den = -den; }
    const g = gcdBig(absBig(num), den);
    this.num = num / g;
    this.den = den / g;
  }
  add(other) {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }
  mul(other) {
    return new Fraction(this.num * other.num, this.den * other.den);
  }
  toString() {
    if (this.den === 1n) return this.num.toString();
    return `${this.num.toString()}/${this.den.toString()}`;
  }
  toPrintable() {
    if (this.num % this.den === 0n) return (this.num / this.den).toString();
    return this.toString();
  }
}


function parseBigIntInBase(str, base) {
  if (typeof str !== 'string') throw new Error('Value must be a string');
  str = str.trim().toLowerCase();
  if (str.length === 0) return 0n;
  let negative = false;
  if (str[0] === '-') { negative = true; str = str.slice(1); }
  let result = 0n;
  for (const ch of str) {
    let digit;
    if (ch >= '0' && ch <= '9') digit = ch.charCodeAt(0) - 48;
    else if (ch >= 'a' && ch <= 'z') digit = ch.charCodeAt(0) - 97 + 10;
    else throw new Error(`Invalid character in value: '${ch}'`);
    if (digit >= base) throw new Error(`Digit '${ch}' >= base ${base}`);
    result = result * BigInt(base) + BigInt(digit);
  }
  return negative ? -result : result;
}

function lagrangeAtZero(points) {
  const k = points.length;
  let total = new Fraction(0n, 1n);
  for (let i = 0; i < k; i++) {
    let xi = points[i].x;
    let yi = points[i].y;
    let term = new Fraction(yi, 1n); 
    for (let j = 0; j < k; j++) {
      if (j === i) continue;
      let xj = points[j].x;
      const numer = -xj;
      const denom = xi - xj;
      if (denom === 0n) throw new Error(`Duplicate x-values detected: x=${xi}`);
      term = term.mul(new Fraction(numer, denom));
    }
    total = total.add(term);
  }
  return total;
}


function main() {
  const inputFile = process.argv[2] || 'input.json';
  const content = fs.readFileSync(path.resolve(inputFile), 'utf8');
  const data = JSON.parse(content);

  if (!data.keys || typeof data.keys.k === 'undefined') {
    console.error("JSON must have a 'keys' object with 'k' and 'n'.");
    process.exit(1);
  }

  const kRequired = Number(data.keys.k);
  if (!Number.isInteger(kRequired) || kRequired <= 0) {
    console.error("Invalid k value in input JSON.");
    process.exit(1);
  }

  
  const points = [];
  for (const key of Object.keys(data)) {
    if (key === 'keys') continue;
    const obj = data[key];
    if (!obj || typeof obj.base === 'undefined' || typeof obj.value === 'undefined') {
      console.warn(`Skipping invalid entry: ${key}`);
      continue;
    }
    const base = Number(obj.base);
    if (!Number.isInteger(base) || base < 2 || base > 36) {
      console.error(`Unsupported base ${obj.base} at key ${key}. Must be 2..36.`);
      process.exit(1);
    }
    const y = parseBigIntInBase(String(obj.value), base);
    const x = BigInt(Number(key)); 
    points.push({ x: x, y: y });
  }

  points.sort((a,b) => (a.x < b.x ? -1 : (a.x > b.x ? 1 : 0)));

  if (points.length < kRequired) {
    console.error(`Not enough points. Found ${points.length} points but k = ${kRequired} required.`);
    process.exit(1);
  }

  const subset = points.slice(0, kRequired);

  console.log(`Using ${subset.length} points for interpolation (x,y):`);
  subset.forEach(p => console.log(`  x=${p.x.toString()}, y=${p.y.toString()}`));

  const cFrac = lagrangeAtZero(subset);
  console.log("\nSecret c (f(0)) = " + cFrac.toPrintable());
}

main();
