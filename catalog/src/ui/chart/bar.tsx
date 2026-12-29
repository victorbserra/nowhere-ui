import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axis, ChartTip, grid, useTicks, type ChartForm } from "@/ui/chart/chart";

/** Horizontal bars. For comparing named groups. */
export const bar: ChartForm = function HorizontalBar({ data, measure, format }) {
  const ticks = useTicks(data, format);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid {...grid} horizontal={false} />
        <XAxis type="number" {...axis} axisLine={false} minTickGap={24} tickFormatter={ticks} />
        <YAxis type="category" dataKey="label" {...axis} width="auto" interval={0} />
        <Tooltip cursor={{ fill: "var(--subtle)", stroke: "none" }} content={<ChartTip measure={measure} format={format} />} />
        <Bar dataKey="value" name={measure} fill="var(--primary)" maxBarSize={24} radius={[0, 4, 4, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
};
