const brands = ["paytm","phonepe","google","amazon","flipkart","hdfcbank","icicibank","onlinesbi","whatsapp","facebook"];
const shorteners = ["bit.ly","tinyurl.com","t.co","goo.gl","is.gd","cutt.ly","rb.gy","ow.ly"];
function distance(a: string, b: string) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j-1] + 1, row[j] + 1, row[j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const norm = (s: string) => s.replace(/rn/g, "m").replace(/0/g, "o").replace(/1/g, "l").replace(/vv/g, "w");
export function checkLink(input: string) {
  const raw = input.trim();
  let url: URL;
  try { url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : "http://" + raw); } catch { return null; }
  const host = url.hostname.replace(/\.$/, "");
  const parts = host.split(".");
  if (/\s/.test(raw) || parts.length < 2) return null;
  const ip = /^(\d+\.){3}\d+$/.test(host) || host.startsWith("[");
  const suffix = /\.(co|org|net|gov|ac|bank)\.in$/.test(host) ? 3 : 2;
  const words = host.split(/[.-]/);
  const found: [boolean, number, string][] = [
    [ip, 3, "IP address used instead of a domain"],
    [words.some(w => brands.some(b => w !== b && (norm(w) === b || (b.length > 5 && distance(w, b) === 1)))), 3, "Looks like a known brand, but is spelled differently"],
    [raw.includes("@"), 3, '"@" symbol in the address'],
    [!/^https:\/\//i.test(raw), 2, "No HTTPS"],
    [shorteners.includes(host.replace(/^www\./, "")), 2, "URL shortener hides the real address"],
    [host.includes("xn--"), 2, "Punycode: letters may imitate another site"],
    [!ip && parts.length - suffix > 3, 1, "More than three subdomains"],
    [/verify|reward|free|kyc/i.test(raw), 1, "Uses words such as verify, reward, free or kyc"],
  ];
  const hits = found.filter(f => f[0]);
  const score = hits.reduce((n, f) => n + f[1], 0);
  return { score, level: score >= 4 ? "High risk" : score >= 2 ? "Suspicious" : "Low risk", reasons: hits.map(f => `${f[2]} (+${f[1]})`) };
}
export const signs: [string, RegExp][] = [
  ["Urgency", /urgent|immediately|today|within \d+|expir\w*|last chance|तुरंत|ತಕ್ಷಣ/i],
  ["Threat to block an account", /block\w*|suspend\w*|deactivat\w*|frozen/i],
  ["Asks for OTP or PIN", /\botp\b|\bpin\b|\bcvv\b|password/i],
  ["Prize offer", /won|winner|prize|lottery|reward|cashback|free/i],
  ["Payment request", /\bpay\b|payment|transfer|fee|₹|\brs\.?\s?\d/i],
  ["Link", /https?:\/\/\S+|www\.\S+|\S+\.(com|in|ly|xyz)\b\S*/i],
];
