'use client';

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

interface Props {
  ingresos: number;
  gastos: number;
}

export function GraficoIngresosGastos({ ingresos, gastos }: Props) {
  const datos = [
    { nombre: 'Ingresos', valor: ingresos },
    { nombre: 'Gastos', valor: gastos },
  ];

  if (ingresos === 0 && gastos === 0) return <p className="suave">Sin movimientos este mes</p>;

  return (
    <div style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie data={datos} dataKey="valor" nameKey="nombre" innerRadius={60} outerRadius={100} label>
            <Cell fill="#16a34a" />
            <Cell fill="#dc2626" />
          </Pie>
          <Tooltip formatter={(valor) => `$ ${Number(valor).toFixed(2)}`} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
