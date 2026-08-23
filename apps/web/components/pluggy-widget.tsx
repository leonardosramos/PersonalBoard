"use client"

import { useState, useEffect } from "react"
import dynamic from "next/dynamic"
import { fetchApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { toast } from "sonner"

// PluggyConnect precisa ser importado dinamicamente para não quebrar no SSR do Next.js
const PluggyConnect = dynamic(
  () => import("react-pluggy-connect").then((mod) => mod.PluggyConnect),
  { ssr: false }
)

export function PluggyWidget({ onSyncStart }: { onSyncStart?: () => void }) {
  const [connectToken, setConnectToken] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleOpen = async () => {
    try {
      setLoading(true)
      const data = await fetchApi("/open-finance/token")
      setConnectToken(data.accessToken)
      setIsOpen(true)
    } catch (error) {
      console.error("Erro ao obter connect token:", error)
      toast.error("Falha ao iniciar conexão com o banco.")
    } finally {
      setLoading(false)
    }
  }

  const handleSuccess = async (itemData: any) => {
    try {
      if (onSyncStart) onSyncStart();
      
      const itemId = itemData.item.id;
      await fetchApi("/open-finance/item", {
        method: "POST",
        body: JSON.stringify({ itemId }),
      })
      
      toast.success("Conexão realizada com sucesso! Seus dados estão sendo sincronizados.");
      
      // Delay pequeno para o toast aparecer antes do reload
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      console.error("Erro ao processar item do Pluggy:", error)
    }
  }

  const handleError = (error: any) => {
    console.error("Erro no Pluggy Connect:", error)
  }

  return (
    <>
      <Button onClick={handleOpen} disabled={loading}>
        {loading ? (
          <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <Plus className="mr-2 h-4 w-4" />
        )}
        Nova Conexão
      </Button>

      {isOpen && connectToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="bg-white w-full max-w-[400px] h-[600px] rounded-xl overflow-hidden shadow-2xl relative">
            <button 
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full text-black hover:bg-gray-200"
            >
              &times;
            </button>
            <PluggyConnect
              connectToken={connectToken}
              includeSandbox={true}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          </div>
        </div>
      )}
    </>
  )
}
