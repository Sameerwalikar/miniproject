"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import FileUpload04 from "@/components/file-upload-04"

export default function SecureDatasetPage() {
  const [columns, setColumns] = useState<string[]>([])
  const [selectedColumn, setSelectedColumn] = useState<string>("")
  const [redactionType, setRedactionType] = useState<string>("")
  const [maskValue, setMaskValue] = useState<string>("")
  const [activeFile, setActiveFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleUpload = async (file: File) => {
    if (!file) return
    setActiveFile(file)
    setColumns([])
    setSelectedColumn("")
    setErrorMessage(null)
    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("http://localhost:8000/upload", {
        method: "POST",
        body: formData,
      })
      const data = await response.json()

      if (data.status === "success" && Array.isArray(data.columns)) {
        setColumns(
          data.columns.map((column: unknown, index: number) => {
            const columnName = String(column ?? "").trim()
            return columnName || `Unnamed Column ${index + 1}`
          }),
        )
      } else if (data.error || data.message) {
        setErrorMessage(data.error || data.message || "Something went wrong processing this file")
      }
    } catch (err) {
      console.error("Upload error:", err)
      setErrorMessage("Something went wrong processing this file")
    } finally {
      setIsUploading(false)
    }
  }

  const handleRedaction = async () => {
    if (!activeFile || !selectedColumn || !redactionType) return

    const formData = new FormData()
    formData.append("file", activeFile)
    formData.append("column", selectedColumn)
    formData.append("action", redactionType)
    
    if (redactionType === "mask") {
      formData.append("mask_value", maskValue)
    }

    const response = await fetch("http://localhost:8000/redact", {
      method: "POST",
      body: formData,
    })

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `redacted_${activeFile.name.replace('.xlsx', '.csv')}`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.URL.revokeObjectURL(url)
  }

  const handleReset = () => {
    setActiveFile(null)
    setColumns([])
    setSelectedColumn("")
    setRedactionType("")
    setMaskValue("")
    setErrorMessage(null)
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-6">
      <Card className="w-full max-w-md border border-[#2A2D33] pt-6 ring-0">
        <CardContent>
          <FileUpload04 onFileSelect={handleUpload} onReset={handleReset} />
        </CardContent>
      </Card>

      {errorMessage && (
        <p className="text-sm text-red-500">{errorMessage}</p>
      )}

      {isUploading && (
        <p className="text-sm text-muted-foreground">Reading file columns...</p>
      )}

      {columns.length > 0 && !isUploading && (
        <Card className="w-full max-w-md border border-[#2A2D33] pt-6 ring-0">
          <CardContent className="space-y-3">
            <Select onValueChange={(val) => setSelectedColumn(val ?? "")} value={selectedColumn || undefined}>
              <SelectTrigger className="h-9 w-full min-w-0 rounded-lg border-[#2A2D33] bg-[#0D0F13] px-2.5 text-xs shadow-none hover:border-[#800020] focus-visible:border-[#800020] focus-visible:ring-0">
                <SelectValue className="min-w-0 truncate" placeholder="Select column to redact" />
              </SelectTrigger>
              <SelectContent className="max-h-56 min-w-40 rounded-lg border border-[#2A2D33] bg-[#101217] p-1 shadow-xl shadow-black/40 ring-0 outline-none focus:outline-none focus:ring-0">
                {columns.map((col, index) => (
                  <SelectItem
                    className="rounded-md px-2.5 py-2 text-xs hover:bg-[#800020]/15 data-highlighted:bg-[#800020]/20"
                    key={`${col}-${index}`}
                    value={col}
                  >
                    {col}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select onValueChange={(val) => setRedactionType(val ?? "")} value={redactionType || undefined}>
              <SelectTrigger className="h-9 w-full min-w-0 rounded-lg border-[#2A2D33] bg-[#0D0F13] px-2.5 text-xs shadow-none hover:border-[#800020] focus-visible:border-[#800020] focus-visible:ring-0">
                <SelectValue className="min-w-0 truncate" placeholder="Select redaction method" />
              </SelectTrigger>
              <SelectContent className="min-w-40 rounded-lg border border-[#2A2D33] bg-[#101217] p-1 shadow-xl shadow-black/40 ring-0 outline-none focus:outline-none focus:ring-0">
                <SelectItem className="rounded-md px-2.5 py-2 text-xs hover:bg-[#800020]/15 data-highlighted:bg-[#800020]/20" value="mask">Mask Data</SelectItem>
                <SelectItem className="rounded-md px-2.5 py-2 text-xs hover:bg-[#800020]/15 data-highlighted:bg-[#800020]/20" value="hash">Hash Data</SelectItem>
                <SelectItem className="rounded-md px-2.5 py-2 text-xs hover:bg-[#800020]/15 data-highlighted:bg-[#800020]/20" value="drop">Drop Column</SelectItem>
              </SelectContent>
            </Select>

            {redactionType === "mask" && (
              <Input
                placeholder="Enter mask value (e.g., ***)"
                value={maskValue}
                onChange={(e) => setMaskValue(e.target.value)}
              />
            )}

            <Button 
              className="w-full" 
              disabled={!selectedColumn || !redactionType || (redactionType === "mask" && !maskValue)}
              onClick={handleRedaction}
            >
              Get File
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}