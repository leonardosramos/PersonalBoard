"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Wallet, CreditCard, PiggyBank, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Account = {
  id: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
  connectionId?: string | null;
};

import { PluggyWidget } from "@/components/pluggy-widget";
import { RefreshCw } from "lucide-react";

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  async function loadData() {
    try {
      setLoading(true);
      const data = await fetchApi("/accounts");
      setAccounts(data);
    } catch (error) {
      console.error("Erro ao buscar contas:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleSync = async (connectionId: string) => {
    if (!connectionId) return;
    try {
      setSyncingId(connectionId);
      await fetchApi(`/open-finance/sync/${connectionId}`, { method: 'POST' });
      alert("Sincronização concluída!");
      loadData();
    } catch (error) {
      console.error("Erro ao sincronizar:", error);
      alert("Erro ao sincronizar. Tente novamente.");
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = async (accountId: string) => {
    if (!confirm("Tem certeza que deseja remover esta conta? Ela não será mais sincronizada.")) return;
    try {
      await fetchApi(`/accounts/${accountId}`, { method: 'DELETE' });
      alert("Conta removida com sucesso!");
      loadData();
    } catch (error) {
      console.error("Erro ao remover conta:", error);
      alert("Erro ao remover conta.");
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "CHECKING": return <Wallet className="h-8 w-8 text-blue-500" />;
      case "CREDIT_CARD": return <CreditCard className="h-8 w-8 text-rose-500" />;
      case "SAVINGS": return <PiggyBank className="h-8 w-8 text-emerald-500" />;
      default: return <Wallet className="h-8 w-8 text-primary" />;
    }
  };

  const getTypeName = (type: string) => {
    switch (type) {
      case "CHECKING": return "Conta Corrente";
      case "CREDIT_CARD": return "Cartão de Crédito";
      case "SAVINGS": return "Conta Poupança";
      default: return "Conta";
    }
  };

  if (loading && accounts.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const totalBalance = accounts.reduce((acc, account) => acc + account.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contas e Cartões</h1>
          <p className="text-muted-foreground mt-2">Gerencie suas contas e saldos.</p>
        </div>
        <PluggyWidget onSyncStart={() => setLoading(true)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {accounts.map((account) => (
          <Card key={account.id} className="relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              {getIcon(account.type)}
            </div>
            <div className="absolute top-2 right-2">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-muted-foreground hover:text-rose-500"
                onClick={() => handleDelete(account.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{account.name}</CardTitle>
              <CardDescription>{getTypeName(account.type)}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold mt-2 ${account.balance < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: account.currency }).format(account.balance)}
              </div>
              {account.connectionId && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-4 w-full"
                  onClick={() => handleSync(account.connectionId as string)}
                  disabled={syncingId === account.connectionId}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${syncingId === account.connectionId ? 'animate-spin' : ''}`} />
                  {syncingId === account.connectionId ? 'Sincronizando...' : 'Sincronizar Agora'}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}

        {accounts.length === 0 && (
          <div className="col-span-4 text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
            Nenhuma conta conectada ainda. Em breve teremos integração via Open Finance!
          </div>
        )}
      </div>
    </div>
  );
}
