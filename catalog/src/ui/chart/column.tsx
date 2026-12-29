import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axis, ChartTip, grid, useTicks, type ChartForm } from "@/ui/chart/chart";

/** Vertical bars. For totals over a few periods. */
export const column: ChartForm = function Column({ data, measure, format }) {
  const ticks = useTicks(data, format);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 8 }}>
        <CartesianGrid {...grid} vertical={false} />
        <XAxis dataKey="label" {...axis} minTickGap={8} />
        <YAxis {...axis} axisLine={false} width="auto" tickFormatter={ticks} />
        <Tooltip cursor={{ fill: "var(--subtle)", stroke: "none" }} content={<ChartTip measure={measure} format={format} />} />
        <Bar dataKey="value" name={measure} fill="var(--primary)" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
};
