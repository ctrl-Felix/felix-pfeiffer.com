export default function Fact({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-black/45">{label}</dt>
      <dd className="whitespace-nowrap text-right tabular-nums">{value}</dd>
    </>
  );
}

export function SourceLink({ href, published }: { href: string; published: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[#0a6cf0] hover:underline">
      Source: results {published} ↗
    </a>
  );
}
