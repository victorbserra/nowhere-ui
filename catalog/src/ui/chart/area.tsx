import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useId } from "react";
import { axis, ChartTip, grid, useTicks, type ChartForm } from "@/ui/chart/chart";

/** A line with the space below it painted. For amounts over many periods. */
export const area: ChartForm = function TimeArea({ data, measure, format }) {
  const ticks = useTicks(data, format);
  const id = useId();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 28, bottom: 0, left: 8 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity={0.35} /><stop offset="1" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid {...grid} vertical={false} />
        <XAxis dataKey="label" {...axis} minTickGap={16} />
        <YAxis {...axis} axisLine={false} width="auto" tickFormatter={ticks} />
        <Tooltip cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }} content={<ChartTip measure={measure} format={format} />} />
        <Area dataKey="value" name={measure} type="monotone" stroke="var(--primary)" strokeWidth={2.5} fill={`url(#${id})`} dot={data.length === 1} activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
};
