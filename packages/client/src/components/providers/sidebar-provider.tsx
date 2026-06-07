'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

type SidebarContextValue = {
  isLeftSidebarOpen: boolean
  isRightSidebarOpen: boolean
  openLeftSidebar: () => void
  closeLeftSidebar: () => void
  toggleLeftSidebar: () => void
  openRightSidebar: () => void
  closeRightSidebar: () => void
  toggleRightSidebar: () => void
}

const SidebarContext = createContext<SidebarContextValue>({
  isLeftSidebarOpen: false,
  isRightSidebarOpen: false,
  openLeftSidebar: () => {},
  closeLeftSidebar: () => {},
  toggleLeftSidebar: () => {},
  openRightSidebar: () => {},
  closeRightSidebar: () => {},
  toggleRightSidebar: () => {},
})

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [isLeftSidebarOpen, setLeftOpen] = useState(false)
  const [isRightSidebarOpen, setRightOpen] = useState(false)

  return (
    <SidebarContext.Provider
      value={{
        isLeftSidebarOpen,
        isRightSidebarOpen,
        openLeftSidebar: () => setLeftOpen(true),
        closeLeftSidebar: () => setLeftOpen(false),
        toggleLeftSidebar: () => setLeftOpen((v) => !v),
        openRightSidebar: () => setRightOpen(true),
        closeRightSidebar: () => setRightOpen(false),
        toggleRightSidebar: () => setRightOpen((v) => !v),
      }}
    >
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebar() {
  return useContext(SidebarContext)
}
