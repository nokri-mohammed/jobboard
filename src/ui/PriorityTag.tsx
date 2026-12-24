const KNOWN = ["Alta", "Media", "Bassa"];

export const PriorityTag = ({ value }: { value: string }) =>
  value ? <span className={`tag ${KNOWN.includes(value) ? `tag-${value.toLowerCase()}` : ""}`}>{value}</span> : null;
