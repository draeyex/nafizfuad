type Data = { height?: string };

const SpacerSection = ({ data }: { data: Data }) => (
  <div className={data.height || "h-[10vh]"} aria-hidden="true" />
);

export default SpacerSection;
