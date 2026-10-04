import { Ruler } from "lucide-react";

/** Body measurements in inches. Our patterns include ~2" ease at bust and 1.5" at waist. */
export const SIZE_CHART = [
  { size: "XS", bust: "32", waist: "26", hip: "35", uk: "6" },
  { size: "S", bust: "34", waist: "28", hip: "37", uk: "8" },
  { size: "M", bust: "36", waist: "30", hip: "39", uk: "10" },
  { size: "L", bust: "38", waist: "32", hip: "41", uk: "12" },
  { size: "XL", bust: "40", waist: "34", hip: "43", uk: "14" },
  { size: "XXL", bust: "42", waist: "36", hip: "45", uk: "16" },
];

export function SizeGuide() {
  return (
    <div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[22rem] text-left text-[0.98rem]">
          <caption className="sr-only">Selvora dress size chart, body measurements in inches</caption>
          <thead className="bg-muted">
            <tr>
              {["Size", "Bust", "Waist", "Hip", "UK"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SIZE_CHART.map((r) => (
              <tr key={r.size} className="border-t">
                <th scope="row" className="px-4 py-3 font-semibold">{r.size}</th>
                <td className="px-4 py-3">{r.bust}&Prime;</td>
                <td className="px-4 py-3">{r.waist}&Prime;</td>
                <td className="px-4 py-3">{r.hip}&Prime;</td>
                <td className="px-4 py-3">{r.uk}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-5 flex gap-3 rounded-xl bg-muted p-4 text-[0.98rem]">
        <Ruler className="mt-0.5 size-5 shrink-0 text-madder" aria-hidden />
        <div className="space-y-1.5">
          <p><strong>How to measure:</strong> keep the tape snug, not tight.</p>
          <p><strong>Bust</strong> — around the fullest part. <strong>Waist</strong> — at your natural waistline, above the navel. <strong>Hip</strong> — around the widest part.</p>
          <p>Between sizes? Send us your measurements on WhatsApp and we&rsquo;ll tell you which one to pick.</p>
        </div>
      </div>
    </div>
  );
}
