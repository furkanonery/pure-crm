'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { ArrowLeft, Trash2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import { AuthLayout } from '@/components/layout'
import { leadService, interactionService } from '@/lib/services'
import { formatDate, formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import type { Lead, Interaction } from '@/lib/types'

const leadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().optional(),
  company: z.string().optional(),
  source: z.string(),
  status: z.string(),
  description: z.string().optional(),
  estimated_value: z.number().optional().nullable(),
})

type LeadFormData = z.infer<typeof leadSchema>

export default function LeadDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const [lead, setLead] = useState<Lead | null>(null)
  const [interactions, setInteractions] = useState<Interaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const leadId = Number(params.id)

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [leadData, interactionsData] = await Promise.all([
          leadService.getById(leadId),
          interactionService.getAll({ lead: leadId }),
        ])
        setLead(leadData)
        setInteractions(interactionsData.results)
        reset({
          name: leadData.name,
          email: leadData.email,
          phone: leadData.phone || '',
          company: leadData.company || '',
          source: leadData.source,
          status: leadData.status,
          description: leadData.description || '',
          estimated_value: leadData.estimated_value,
        })
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load lead.',
        })
        router.push('/leads')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [leadId])

  const onSubmit = async (data: LeadFormData) => {
    setIsSaving(true)
    try {
      const updatedLead = await leadService.update(leadId, data)
      setLead(updatedLead)
      toast({
        title: 'Lead updated',
        description: 'The lead has been successfully updated.',
      })
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to update lead.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this lead?')) return

    try {
      await leadService.delete(leadId)
      toast({
        title: 'Lead deleted',
        description: 'The lead has been successfully deleted.',
      })
      router.push('/leads')
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete lead.',
      })
    }
  }

  const handleConvert = async () => {
    if (!confirm('Convert this lead to a customer?')) return

    try {
      const result = await leadService.convert(leadId)
      toast({
        title: 'Lead converted',
        description: 'The lead has been converted to a customer.',
      })
      router.push(`/customers/${result.customer_id}`)
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.response?.data?.error || 'Failed to convert lead.',
      })
    }
  }

  if (isLoading) {
    return (
      <AuthLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[400px] w-full" />
        </div>
      </AuthLayout>
    )
  }

  const canConvert = lead && !['won', 'lost'].includes(lead.status) && !lead.converted_to_customer

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/leads">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{lead?.name}</h1>
              <p className="text-muted-foreground">{lead?.company}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {canConvert && (
              <Button variant="outline" onClick={handleConvert}>
                <ArrowRight className="mr-2 h-4 w-4" />
                Convert to Customer
              </Button>
            )}
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>

        {lead?.converted_to_customer && (
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-6">
              <p className="text-green-800">
                This lead has been converted to a customer.{' '}
                <Link
                  href={`/customers/${lead.converted_to_customer}`}
                  className="font-medium underline"
                >
                  View Customer
                </Link>
              </p>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="details">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="interactions">
              Interactions ({interactions.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Lead Information</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name *</Label>
                      <Input id="name" {...register('name')} />
                      {errors.name && (
                        <p className="text-sm text-destructive">{errors.name.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email *</Label>
                      <Input id="email" type="email" {...register('email')} />
                      {errors.email && (
                        <p className="text-sm text-destructive">{errors.email.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input id="phone" {...register('phone')} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="company">Company</Label>
                      <Input id="company" {...register('company')} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="source">Source</Label>
                      <Select
                        defaultValue={lead?.source}
                        onValueChange={(value) => setValue('source', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select source" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="website">Website</SelectItem>
                          <SelectItem value="referral">Referral</SelectItem>
                          <SelectItem value="social">Social Media</SelectItem>
                          <SelectItem value="email">Email Campaign</SelectItem>
                          <SelectItem value="cold_call">Cold Call</SelectItem>
                          <SelectItem value="trade_show">Trade Show</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select
                        defaultValue={lead?.status}
                        onValueChange={(value) => setValue('status', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="contacted">Contacted</SelectItem>
                          <SelectItem value="qualified">Qualified</SelectItem>
                          <SelectItem value="proposal">Proposal</SelectItem>
                          <SelectItem value="negotiation">Negotiation</SelectItem>
                          <SelectItem value="won">Won</SelectItem>
                          <SelectItem value="lost">Lost</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="estimated_value">Estimated Value ($)</Label>
                      <Input
                        id="estimated_value"
                        type="number"
                        {...register('estimated_value', { valueAsNumber: true })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" {...register('description')} rows={4} />
                  </div>

                  <div className="flex justify-end gap-4">
                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="interactions" className="mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Interactions</CardTitle>
                <Button asChild>
                  <Link href={`/interactions/new?lead=${leadId}`}>
                    Add Interaction
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {interactions.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">
                    No interactions yet
                  </p>
                ) : (
                  <div className="space-y-4">
                    {interactions.map((interaction) => (
                      <div
                        key={interaction.id}
                        className="flex items-start justify-between p-4 border rounded-lg"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium capitalize">
                              {interaction.interaction_type}
                            </span>
                            {interaction.subject && (
                              <span className="text-muted-foreground">
                                - {interaction.subject}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {interaction.notes}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatDate(interaction.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AuthLayout>
  )
}
