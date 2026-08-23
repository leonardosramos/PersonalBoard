"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import { ArrowDownIcon, ArrowUpIcon, WalletIcon } from "lucide-react";

type Transaction = {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  date: string;
  category: { name: string; color: string };
};

type Account = {
  id: string;
  balance: number;
};

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(currentDate.getFullYear());

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [txData, accData] = await Promise.all([
          fetchApi("/transactions"),
          fetchApi("/accounts")
        ]);
        setTransactions(txData);
        setAccounts(accData);
      } catch (error) {
        console.error("Erro ao buscar dados para análise:", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  // Dados filtrados pelo mês/ano selecionado
  const {
    filteredTransactions,
    totalIncome,
    totalExpense,
    categoryData,
    topExpenses,
    dailyBalances,
    cashflowData
  } = useMemo(() => {
    if (transactions.length === 0 && accounts.length === 0) return {
      filteredTransactions: [], totalIncome: 0, totalExpense: 0,
      categoryData: [], topExpenses: [], dailyBalances: [], cashflowData: []
    };

    const startOfMonth = new Date(selectedYear, selectedMonth, 1);
    const endOfMonth = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59);

    const filtered = transactions.filter(t => {
      const date = new Date(t.date);
      return date >= startOfMonth && date <= endOfMonth;
    });

    let income = 0;
    let expense = 0;
    const catMap = new Map();

    filtered.forEach(t => {
      if (t.type === "INCOME") {
        income += t.amount;
      } else {
        const amount = Math.abs(t.amount);
        expense += amount;
        const catName = t.category?.name || "Outros";
        const catColor = t.category?.color || "#ccc";
        if (catMap.has(catName)) {
          catMap.get(catName).value += amount;
        } else {
          catMap.set(catName, { name: catName, value: amount, color: catColor });
        }
      }
    });

    const categories = Array.from(catMap.values()).sort((a, b) => b.value - a.value);
    
    // Top 5 expenses
    const topExp = filtered
      .filter(t => t.type === "EXPENSE")
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
      .slice(0, 5);

    // Saldo Total Atual (base para o retroativo)
    const currentTotalBalance = accounts.reduce((acc, account) => acc + account.balance, 0);

    // Evolução do Saldo e Fluxo de Caixa Diário
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const balanceEv = [];
    const cashflow = [];
    
    const now = new Date();

    for (let day = 1; day <= daysInMonth; day++) {
      const currentLoopDate = new Date(selectedYear, selectedMonth, day, 23, 59, 59);
      
      // Para o fluxo de caixa diário (receitas vs despesas do dia)
      const startOfDay = new Date(selectedYear, selectedMonth, day, 0, 0, 0);
      const txsInDay = filtered.filter(t => {
        const d = new Date(t.date);
        return d >= startOfDay && d <= currentLoopDate;
      });
      let dayIncome = 0;
      let dayExpense = 0;
      txsInDay.forEach(t => {
        if (t.type === 'INCOME') dayIncome += t.amount;
        else dayExpense += Math.abs(t.amount);
      });
      
      if (dayIncome > 0 || dayExpense > 0) {
        cashflow.push({
          date: `${day.toString().padStart(2, '0')}/${(selectedMonth+1).toString().padStart(2, '0')}`,
          Receitas: dayIncome,
          Despesas: dayExpense
        });
      }

      // Para evolução do saldo (só plota até o dia de hoje)
      if (currentLoopDate <= now) {
        const txsAfter = transactions.filter(t => new Date(t.date) > currentLoopDate);
        let balanceAtDate = currentTotalBalance;
        for (const t of txsAfter) {
          if (t.type === 'INCOME') balanceAtDate -= t.amount;
          else balanceAtDate += Math.abs(t.amount);
        }
        balanceEv.push({
          date: `${day.toString().padStart(2, '0')}/${(selectedMonth+1).toString().padStart(2, '0')}`,
          Saldo: balanceAtDate
        });
      }
    }

    return {
      filteredTransactions: filtered,
      totalIncome: income,
      totalExpense: expense,
      categoryData: categories,
      topExpenses: topExp,
      dailyBalances: balanceEv,
      cashflowData: cashflow
    };
  }, [transactions, accounts, selectedMonth, selectedYear]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background border rounded-lg shadow-lg p-3">
          <p className="font-medium mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-muted-foreground">{entry.name}:</span>
              <span className="font-bold">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Análises</h1>
          <p className="text-muted-foreground mt-2">Visão aprofundada da sua saúde financeira.</p>
        </div>
        
        {/* Filtros */}
        <div className="flex items-center gap-3 bg-card p-2 rounded-lg border shadow-sm">
          <select 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="bg-transparent border-none text-sm focus:ring-0 cursor-pointer outline-none w-[120px]"
          >
            {MONTHS.map((m, i) => (
              <option key={i} value={i} className="text-foreground bg-background">{m}</option>
            ))}
          </select>
          
          <div className="w-px h-6 bg-border" />
          
          <select 
            value={selectedYear} 
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="bg-transparent border-none text-sm focus:ring-0 cursor-pointer outline-none w-[80px]"
          >
            {[currentDate.getFullYear() - 1, currentDate.getFullYear()].map(y => (
              <option key={y} value={y} className="text-foreground bg-background">{y}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          {/* Cards de Resumo */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Receitas no Mês</CardTitle>
                <ArrowUpIcon className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-500 truncate" title={formatCurrency(totalIncome)}>{formatCurrency(totalIncome)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Despesas no Mês</CardTitle>
                <ArrowDownIcon className="h-4 w-4 text-rose-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-rose-500 truncate" title={formatCurrency(totalExpense)}>{formatCurrency(totalExpense)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Saldo do Período</CardTitle>
                <WalletIcon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div 
                  className={`text-2xl font-bold truncate ${totalIncome - totalExpense >= 0 ? 'text-primary' : 'text-rose-500'}`}
                  title={formatCurrency(totalIncome - totalExpense)}
                >
                  {formatCurrency(totalIncome - totalExpense)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Gráficos Principais */}
          <div className="grid gap-6 md:grid-cols-2">
            
            {/* Evolução do Saldo */}
            <Card className="col-span-1 md:col-span-2">
              <CardHeader>
                <CardTitle>Evolução do Saldo (Todas as Contas)</CardTitle>
                <CardDescription>Acompanhe como seu patrimônio líquido oscilou dia a dia.</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {dailyBalances.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyBalances} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.2} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{fontSize: 12}} />
                      <YAxis tickFormatter={(val) => `R$ ${val}`} axisLine={false} tickLine={false} tick={{fontSize: 12}} width={80}/>
                      <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }} />
                      <Line 
                        type="monotone" 
                        dataKey="Saldo" 
                        stroke="#8b5cf6" 
                        strokeWidth={3}
                        dot={false}
                        activeDot={{ r: 6, fill: "#8b5cf6", stroke: "var(--background)", strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">Sem dados suficientes.</div>
                )}
              </CardContent>
            </Card>

            {/* Despesas por Categoria */}
            <Card>
              <CardHeader>
                <CardTitle>Despesas por Categoria</CardTitle>
                <CardDescription>Onde seu dinheiro foi gasto.</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] flex items-center justify-center">
                {categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px' }}/>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-muted-foreground">Nenhuma despesa registrada.</div>
                )}
              </CardContent>
            </Card>

            {/* Top 5 Gastos */}
            <Card>
              <CardHeader>
                <CardTitle>Top 5 Maiores Gastos</CardTitle>
                <CardDescription>Suas maiores saídas individuais neste mês.</CardDescription>
              </CardHeader>
              <CardContent>
                {topExpenses.length > 0 ? (
                  <div className="space-y-4 mt-2">
                    {topExpenses.map((expense) => (
                      <div key={expense.id} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                        <div className="space-y-1">
                          <p className="font-medium text-sm leading-none">{expense.description}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{new Date(expense.date).toLocaleDateString('pt-BR')}</span>
                            <span 
                              className="px-2 py-0.5 rounded-full font-medium" 
                              style={{ backgroundColor: `${expense.category?.color}20`, color: expense.category?.color }}
                            >
                              {expense.category?.name}
                            </span>
                          </div>
                        </div>
                        <div className="font-bold text-rose-500">
                          {formatCurrency(Math.abs(expense.amount))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-[200px] items-center justify-center text-muted-foreground">Nenhuma despesa registrada.</div>
                )}
              </CardContent>
            </Card>

            {/* Fluxo de Caixa */}
            <Card className="col-span-1 md:col-span-2">
              <CardHeader>
                <CardTitle>Fluxo de Caixa Diário</CardTitle>
                <CardDescription>Dias em que você mais recebeu e mais gastou.</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                {cashflowData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cashflowData} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.2} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{fontSize: 12}} />
                      <YAxis tickFormatter={(val) => `R$ ${val}`} axisLine={false} tickLine={false} tick={{fontSize: 12}} width={80}/>
                      <RechartsTooltip content={<CustomTooltip />} cursor={{fill: 'rgba(255,255,255,0.05)'}} />
                      <Legend wrapperStyle={{ fontSize: '12px' }}/>
                      <Bar dataKey="Receitas" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                      <Bar dataKey="Despesas" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">Sem dados suficientes.</div>
                )}
              </CardContent>
            </Card>

          </div>
        </>
      )}
    </div>
  );
}
