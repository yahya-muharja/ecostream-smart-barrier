import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Title, Tooltip, Legend);

// Ambang batas sistem: <60 NORMAL, 60-79 WARNING, >=80 CRITICAL
const THRESHOLDS = [
  { value: 60, color: '#F59E0B', label: 'WARNING 60%' },
  { value: 80, color: '#EF4444', label: 'CRITICAL 80%' },
];

const thresholdLines = {
  id: 'thresholdLines',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, scales } = chart;
    if (!scales?.y) return;
    ctx.save();
    THRESHOLDS.forEach((t) => {
      const y = scales.y.getPixelForValue(t.value);
      if (y < chartArea.top || y > chartArea.bottom) return;
      ctx.beginPath();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = t.color;
      ctx.moveTo(chartArea.left, y);
      ctx.lineTo(chartArea.right, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label diberi latar putih agar tidak menimpa garis data.
      ctx.font = '600 10px "Segoe UI", sans-serif';
      const labelW = ctx.measureText(t.label).width;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(chartArea.left + 3, y - 15, labelW + 8, 14);
      ctx.fillStyle = t.color;
      ctx.textAlign = 'left';
      ctx.fillText(t.label, chartArea.left + 7, y - 4);
    });
    ctx.restore();
  },
};

export default function TelemetryChart({ data = [] }) {
  const chartData = {
    labels: data.map((d) => {
      const t = new Date(d.recorded_at);
      return isNaN(t) ? '' : t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }),
    datasets: [
      {
        label: 'Kapasitas (%)',
        data: data.map((d) => d.capacity_percent),
        borderColor: '#0D9488',
        backgroundColor: 'rgba(13, 148, 136, 0.1)',
        fill: true,
        tension: 0.2,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1E3A5F',
        titleColor: '#FFFFFF',
        bodyColor: '#FFFFFF',
        padding: 12,
        displayColors: false,
        callbacks: {
          label: (item) => `Kapasitas ${item.parsed.y}%`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748B', maxTicksLimit: 8, maxRotation: 0, autoSkip: true },
      },
      y: {
        min: 0,
        max: 100,
        grid: { color: '#E2E8F0' },
        ticks: { color: '#64748B', stepSize: 20 },
      },
    },
    interaction: { intersect: false, mode: 'index' },
  };

  return <Line data={chartData} options={options} plugins={[thresholdLines]} height={300} />;
}
