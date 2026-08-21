"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

type Transaction = {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  date: string;
  category: { name: string; color: string };
};

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [expenseData, setExpenseData] = useState<any[]>([]);
  const [incomeVsExpense, setIncomeVsExpense] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const transactions = await fetchApi("/transactions");
        
        // Dados para gráfico de pizza (Despesas por Categoria)
        const expenses = transactions.filter((t: Transaction) => t.type === "EXPENSE");
        const categoryMap = new Map();
        
        expenses.forEach((t: Transaction) => {
          const catName = t.category?.name || "Outros";
          const catColor = t.category?.color || "#ccc";
          const amount = Math.abs(t.amount);
          
          if (categoryMap.has(catName)) {
            categoryMap.get(catName).value += amount;
          } else {
            categoryMap.set(catName, { name: catName, value: amount, color: catColor });
          }
        });
        
        setExpenseData(Array.from(categoryMap.values()).sort((a, b) => b.value - a.value));

        // Dados para gráfico de barras (Receitas vs Despesas)
        const income = transactions
          .filter((t: Transaction) => t.type === "INCOME")
          .reduce((acc: number, t: Transaction) => acc + t.amount, 0);
        const expense = expenses.reduce((acc: number, t: Transaction) => acc + Math.abs(t.amount), 0);
        
        setIncomeVsExpense([
          { name: "Receitas", valor: income, fill: "#10b981" },
          { name: "Despesas", valor: expense, fill: "#f43f5e" }
        ]);

      } catch (error) {
        console.error("Erro ao buscar dados para análise:", error);
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Análises</h1>
        <p className="text-muted-foreground mt-2">Entenda para onde vai o seu dinheiro com inteligência.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Despesas por Categoria</CardTitle>
            <CardDescription>Distribuição dos seus gastos neste mês.</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] flex items-center justify-center">
            {expenseData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {expenseData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-muted-foreground">Nenhuma despesa registrada.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Receitas vs Despesas</CardTitle>
            <CardDescription>Visão geral do seu fluxo de caixa.</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpense} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.2} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis 
                  tickFormatter={(value) => `R$ ${value}`} 
                  axisLine={false} 
                  tickLine={false}
                  width={80}
                />
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value)}
                  cursor={{fill: 'transparent'}}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="valor" radius={[4, 4, 0, 0]} maxBarSize={60} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
