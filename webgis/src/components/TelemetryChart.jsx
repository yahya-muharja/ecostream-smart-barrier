import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function TelemetryChart({ data = [] }) {
  const chartData = {
    labels: data.map(d => {
      try {
        return new Date(d.recorded_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } catch { return ''; }
    }),
    datasets: [
      {
        label: 'Kapasitas (%)',
        data: data.map(d => d.capacity_percent),
        borderColor: '#0D9488',
        backgroundColor: 'rgba(13, 148, 136, 0.1)',
        fill: true,
        tension: 0.2,
        pointRadius: 3,
        pointHoverRadius: 5,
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
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#64748B', maxTicksLimit: 10 } },
      y: {
        min: 0,
        max: 100,
        grid: { color: '#E2E8F0' },
        ticks: { color: '#64748B', stepSize: 20 },
      },
    },
    interaction: { intersect: false, mode: 'index' },
  };

  return <Line data={chartData} options={options} height={300} />;
}
