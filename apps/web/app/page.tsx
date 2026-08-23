import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="flex flex-col sm:flex-row items-center justify-between p-6 w-full max-w-6xl mx-auto gap-4 sm:gap-0 text-center sm:text-left">
        <h1 className="text-2xl font-bold tracking-tight">Personal Board</h1>
        <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-4">
          <Button asChild variant="ghost">
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Começar Agora</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center p-6 mt-16 max-w-4xl mx-auto">
        <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl mb-6">
          Suas finanças <span className="text-primary">centralizadas</span> e no controle.
        </h2>
        <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
          Conecte suas contas via Open Finance, visualize seus gastos, e planeje seu futuro em um único dashboard intuitivo. Sem transações, apenas insights poderosos.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center px-4">
          <Button asChild size="lg" className="h-12 w-full sm:w-auto px-8 text-base">
            <Link href="/register">
              Criar Conta Gratuita
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 w-full sm:w-auto px-8 text-base">
            <Link href="/login">
              Acessar Painel
            </Link>
          </Button>
        </div>
      </main>

      <footer className="py-6 text-center text-sm text-muted-foreground mt-auto border-t">
        <p>© {new Date().getFullYear()} Personal Board. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}
