import { useEffect, useRef } from "react";
import { init, use } from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
use([BarChart, LineChart, GridComponent, TooltipComponent, CanvasRenderer]);
export default function Chart({
  a,
  line = 0.1,
}: {
  a: number[];
  line?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = init(ref.current!);
    c.setOption({
      tooltip: {
        trigger: "axis",
        confine: true,
        valueFormatter: (n: number) => n.toFixed(2) + "%",
      },
      grid: { top: 15, right: 12, left: 46, bottom: 26 },
      xAxis: {
        type: "category",
        data: Array.from({ length: a.length || 10 }, (_, i) => i),
        axisLabel: { color: "#8490a0" },
        axisTick: { show: false },
        axisLine: { show: false },
      },
      yAxis: {
        type: "value",
        axisLabel: { formatter: "{value}%", color: "#8490a0" },
        splitLine: { lineStyle: { color: "#899ab833", type: "dashed" } },
        min: 0,
        max: Math.max(20, Math.ceil(Math.max(...a) * 10) * 10),
      },
      series: [
        {
          name: "สัดส่วน",
          type: "bar",
          data: a.map((v) => 100 * v),
          barMaxWidth: 38,
          itemStyle: { borderRadius: [5, 5, 0, 0], color: "#00aa91" },
        },
        {
          name: "เกณฑ์สุ่ม",
          type: "line",
          symbol: "none",
          data: Array(a.length || 10).fill(100 * line),
          lineStyle: { type: "dashed", color: "#f59d39" },
        },
      ],
    });
    const obs = new ResizeObserver(() => c.resize());
    obs.observe(ref.current!);
    return () => {
      obs.disconnect();
      c.dispose();
    };
  }, [a, line]);
  return <div className="h-60" ref={ref} />;
}
