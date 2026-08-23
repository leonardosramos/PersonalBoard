"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowDownRight, ArrowUpRight, Wallet, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

type Transaction = {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  date: string;
  category: { name: string; color: string };
};

type Insight = {
  id: string;
  type: "INFO" | "WARNING" | "SUCCESS";
  content: string;
  createdAt: string;
};

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });

  useEffect(() => {
    async function loadData() {
      try {
        const [data, accountsData] = await Promise.all([
          fetchApi("/transactions"),
          fetchApi("/accounts").catch(() => [])
        ]);

        setTransactions(data);
        
        // Fetch Insights
        const insightsData = await fetchApi("/insights").catch(() => []);
        setInsights(insightsData);
        
        const inc = data.filter((t: Transaction) => t.type === "INCOME").reduce((acc: number, t: Transaction) => acc + t.amount, 0);
        const exp = data.filter((t: Transaction) => t.type === "EXPENSE").reduce((acc: number, t: Transaction) => acc + Math.abs(t.amount), 0);
        
        const realBalance = accountsData.reduce((acc: number, account: any) => acc + account.balance, 0);

        setSummary({
          income: inc,
          expense: exp,
          balance: realBalance
        });

        // Agrupar dados para o Gráfico de Evolução de Saldo Diário
        const sorted = [...data].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        // O saldo inicial (antes da primeira transação) é o saldo atual menos o impacto de todas as transações
        let runningBalance = realBalance - inc + exp;
        const dailyMap = new Map();
        
        sorted.forEach((t) => {
           runningBalance += t.type === 'INCOME' ? t.amount : -Math.abs(t.amount);
           const day = new Date(t.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
           dailyMap.set(day, { date: day, saldo: runningBalance });
        });
        
        setChartData(Array.from(dailyMap.values()));

      } catch (error) {
        console.error("Erro ao buscar dados:", error);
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

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Visão Geral</h1>
        <p className="text-muted-foreground mt-2">Bem-vindo de volta! Aqui está o resumo das suas finanças com inteligência.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Atual</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate" title={formatCurrency(summary.balance)}>
              {formatCurrency(summary.balance)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Soma de todas as contas</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receitas</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500 truncate" title={formatCurrency(summary.income)}>
              {formatCurrency(summary.income)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Este mês</p>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 md:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Despesas</CardTitle>
            <ArrowDownRight className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-500 truncate" title={formatCurrency(summary.expense)}>
              {formatCurrency(summary.expense)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Este mês</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle>Evolução Financeira</CardTitle>
            <CardDescription>O histórico do seu saldo nos dias em que houve transações.</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px] md:h-[300px]">
             {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.2} />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{fontSize: 12}} />
                    <YAxis 
                      tickFormatter={(value) => `R$ ${value}`} 
                      axisLine={false} 
                      tickLine={false}
                      tick={{fontSize: 12}}
                      width={80}
                    />
                    <Tooltip 
                      formatter={(value: any) => formatCurrency(value as number)}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Line type="monotone" dataKey="saldo" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
             ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
                  Sem dados suficientes para o gráfico.
                </div>
             )}
          </CardContent>
        </Card>

        <Card className="md:col-span-3">
          <CardHeader>
             <CardTitle>Insights Inteligentes</CardTitle>
             <CardDescription>Análises automáticas sobre suas finanças.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {insights.length > 0 ? (
                insights.map(insight => (
                  <div key={insight.id} className="flex gap-3 items-start p-4 bg-muted/40 rounded-xl border border-muted/50">
                     {insight.type === 'INFO' && <Info className="text-blue-500 w-5 h-5 mt-0.5 shrink-0" />}
                     {insight.type === 'WARNING' && <AlertCircle className="text-rose-500 w-5 h-5 mt-0.5 shrink-0" />}
                     {insight.type === 'SUCCESS' && <CheckCircle2 className="text-emerald-500 w-5 h-5 mt-0.5 shrink-0" />}
                     <div>
                        <p className="text-sm leading-relaxed">{insight.content}</p>
                        <span className="text-[10px] text-muted-foreground mt-1 block">
                          Gerado {new Date(insight.createdAt).toLocaleDateString('pt-BR')}
                        </span>
                     </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Sincronize sua conta para gerar novos insights.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Últimas Transações</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transactions.slice(0, 5).map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium shadow-sm"
                    style={{ backgroundColor: transaction.category?.color || '#ccc' }}
                  >
                    {transaction.category?.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{transaction.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(transaction.date).toLocaleDateString('pt-BR')} • {transaction.category?.name}
                    </p>
                  </div>
                </div>
                <div className={`font-bold ${transaction.type === 'INCOME' ? 'text-emerald-500' : 'text-foreground'}`}>
                  {transaction.type === 'INCOME' ? '+' : ''}
                  {formatCurrency(transaction.amount)}
                </div>
              </div>
            ))}
            
            {transactions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma transação encontrada.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
