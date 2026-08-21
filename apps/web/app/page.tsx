import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="flex items-center justify-between p-6 w-full max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight">Personal Board</h1>
        <div className="flex items-center gap-4">
          <Link href="/login">
            <Button variant="ghost">Entrar</Button>
          </Link>
          <Link href="/register">
            <Button>Começar Agora</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center p-6 mt-16 max-w-4xl mx-auto">
        <h2 className="text-5xl font-extrabold tracking-tight sm:text-6xl mb-6">
          Suas finanças <span className="text-primary">centralizadas</span> e no controle.
        </h2>
        <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
          Conecte suas contas via Open Finance, visualize seus gastos, e planeje seu futuro em um único dashboard intuitivo. Sem transações, apenas insights poderosos.
        </p>
        <div className="flex items-center gap-4">
          <Link href="/register">
            <Button size="lg" className="h-12 px-8 text-base">
              Criar Conta Gratuita
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg" className="h-12 px-8 text-base">
              Acessar Painel
            </Button>
          </Link>
        </div>
      </main>

      <footer className="py-6 text-center text-sm text-muted-foreground mt-auto border-t">
        <p>© {new Date().getFullYear()} Personal Board. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}
