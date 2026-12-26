"use client";

import { PieChart, Pie } from "recharts";

// Phần vẽ của AttendanceGauge (nạp động, không SSR).
const AttendanceGaugeChart = ({
  width,
  height,
  cy,
  innerRadius,
  outerRadius,
  present,
  absent,
}: {
  width: number;
  height: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  present: number;
  absent: number;
}) => (
  <PieChart width={width} height={height}>
    <Pie
      dataKey="count"
      startAngle={180}
      endAngle={0}
      cx={width / 2}
      cy={cy}
      innerRadius={innerRadius}
      outerRadius={outerRadius}
      stroke="none"
      data={[
        { name: "present", count: present, fill: "#C3EBFA" },
        { name: "absent", count: absent, fill: "#FAE27C" },
      ]}
    />
  </PieChart>
);

export default AttendanceGaugeChart;
