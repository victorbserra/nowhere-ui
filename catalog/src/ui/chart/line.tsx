import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axis, ChartTip, grid, useTicks, type ChartForm } from "@/ui/chart/chart";

/** For change over many periods. */
export const line: ChartForm = function TimeLine({ data, measure, format }) {
  const ticks = useTicks(data, format);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 28, bottom: 0, left: 8 }}>
        <CartesianGrid {...grid} vertical={false} />
        <XAxis dataKey="label" {...axis} minTickGap={16} />
        <YAxis {...axis} axisLine={false} width="auto" tickFormatter={ticks} />
        <Tooltip cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }} content={<ChartTip measure={measure} format={format} />} />
        <Line dataKey="value" name={measure} type="monotone" stroke="var(--primary)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" dot={data.length === 1} activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
};
