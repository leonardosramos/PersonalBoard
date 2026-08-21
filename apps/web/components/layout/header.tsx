"use client";

import { Bell } from "lucide-react";
import { ThemeToggle } from "../theme-toggle";

export function Header() {
  return (
    <header className="h-16 flex items-center justify-between px-8 bg-card/50 backdrop-blur-sm border-b border-border sticky top-0 z-10">
      <div className="flex items-center gap-4">
        {/* Espaço reservado para breadcrumbs ou título da página */}
      </div>
      
      <div className="flex items-center gap-4">
        <ThemeToggle />
        
        <button className="p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors relative">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-destructive border border-card"></span>
        </button>
        
        <div className="flex items-center gap-3 pl-4 border-l border-border">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium leading-none">Usuário</p>
            <p className="text-xs text-muted-foreground mt-1">teste@teste.com</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm">
            U
          </div>
        </div>
      </div>
    </header>
  );
}
