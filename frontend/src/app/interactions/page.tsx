'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Search, MoreHorizontal, CheckCircle, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { AuthLayout } from '@/components/layout'
import { interactionService } from '@/lib/services'
import { formatDateTime } from '@/lib/utils'
import { useToast } from '@/components/ui/use-toast'
import type { Interaction, PaginatedResponse } from '@/lib/types'

const typeColors: Record<string, 'default' | 'success' | 'warning' | 'destructive' | 'secondary'> = {
  call: 'default',
  email: 'secondary',
  meeting: 'warning',
  note: 'default',
  task: 'success',
}

export default function InteractionsPage() {
  const { toast } = useToast()
  const [interactions, setInteractions] = useState<Interaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [interactionType, setInteractionType] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchInteractions = async () => {
    setIsLoading(true)
    try {
      const params: any = { page }
      if (search) params.search = search
      if (interactionType !== 'all') params.interaction_type = interactionType

      const response: PaginatedResponse<Interaction> = await interactionService.getAll(params)
      setInteractions(response.results)
      setTotalPages(Math.ceil(response.count / 10))
    } catch (error) {
      console.error('Failed to fetch interactions:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchInteractions()
  }, [page, interactionType])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchInteractions()
  }

  const handleComplete = async (id: number) => {
    try {
      await interactionService.complete(id)
      toast({
        title: 'Interaction completed',
        description: 'The interaction has been marked as completed.',
      })
      fetchInteractions()
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to complete interaction.',
      })
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this interaction?')) return

    try {
      await interactionService.delete(id)
      toast({
        title: 'Interaction deleted',
        description: 'The interaction has been successfully deleted.',
      })
      fetchInteractions()
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete interaction.',
      })
    }
  }

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Interactions</h1>
            <p className="text-muted-foreground">
              Track all customer and lead interactions
            </p>
          </div>
          <Button asChild>
            <Link href="/interactions/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Interaction
            </Link>
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <form onSubmit={handleSearch} className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search interactions..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </form>
              <Select value={interactionType} onValueChange={setInteractionType}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="call">Phone Call</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="meeting">Meeting</SelectItem>
                  <SelectItem value="note">Note</SelectItem>
                  <SelectItem value="task">Task</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Interaction List */}
        <Card>
          <CardHeader>
            <CardTitle>All Interactions</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : interactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No interactions found
              </div>
            ) : (
              <div className="space-y-4">
                {interactions.map((interaction) => (
                  <div
                    key={interaction.id}
                    className="flex items-start justify-between p-4 border rounded-lg hover:bg-muted/50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={typeColors[interaction.interaction_type]}>
                          {interaction.interaction_type}
                        </Badge>
                        {interaction.is_completed && (
                          <Badge variant="success">Completed</Badge>
                        )}
                        {interaction.subject && (
                          <span className="font-medium">{interaction.subject}</span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {interaction.notes}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>
                          Contact:{' '}
                          <Link
                            href={`/${interaction.contact_type}s/${interaction.customer || interaction.lead}`}
                            className="text-primary hover:underline"
                          >
                            {interaction.contact_name}
                          </Link>
                        </span>
                        <span>•</span>
                        <span>{formatDateTime(interaction.created_at)}</span>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {!interaction.is_completed && (
                          <DropdownMenuItem onClick={() => handleComplete(interaction.id)}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Mark Complete
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => handleDelete(interaction.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <span className="flex items-center px-4">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AuthLayout>
  )
}
