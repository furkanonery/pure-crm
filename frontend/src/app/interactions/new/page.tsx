'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { AuthLayout } from '@/components/layout'
import { interactionService, customerService, leadService } from '@/lib/services'
import Link from 'next/link'
import type { Customer, Lead } from '@/lib/types'

const interactionSchema = z.object({
  customer: z.number().optional().nullable(),
  lead: z.number().optional().nullable(),
  interaction_type: z.string().min(1, 'Type is required'),
  subject: z.string().optional(),
  notes: z.string().min(1, 'Notes are required'),
  scheduled_at: z.string().optional(),
})

type InteractionFormData = z.infer<typeof interactionSchema>

export default function NewInteractionPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [contactType, setContactType] = useState<'customer' | 'lead'>('customer')

  const preselectedCustomer = searchParams.get('customer')
  const preselectedLead = searchParams.get('lead')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<InteractionFormData>({
    resolver: zodResolver(interactionSchema),
    defaultValues: {
      interaction_type: 'note',
      customer: preselectedCustomer ? Number(preselectedCustomer) : null,
      lead: preselectedLead ? Number(preselectedLead) : null,
    },
  })

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const [customersRes, leadsRes] = await Promise.all([
          customerService.getAll({ page: 1 }),
          leadService.getAll({ page: 1 }),
        ])
        setCustomers(customersRes.results)
        setLeads(leadsRes.results)
      } catch (error) {
        console.error('Failed to fetch contacts:', error)
      }
    }

    fetchContacts()

    if (preselectedLead) {
      setContactType('lead')
    }
  }, [])

  const onSubmit = async (data: InteractionFormData) => {
    // Ensure only one contact type is set
    if (contactType === 'customer') {
      data.lead = null
    } else {
      data.customer = null
    }

    if (!data.customer && !data.lead) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please select a customer or lead.',
      })
      return
    }

    setIsLoading(true)
    try {
      await interactionService.create(data)
      toast({
        title: 'Interaction created',
        description: 'The interaction has been successfully created.',
      })
      
      if (data.customer) {
        router.push(`/customers/${data.customer}`)
      } else if (data.lead) {
        router.push(`/leads/${data.lead}`)
      } else {
        router.push('/interactions')
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to create interaction.',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/interactions">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">New Interaction</h1>
            <p className="text-muted-foreground">
              Log a new interaction with a customer or lead
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Interaction Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Contact Type</Label>
                  <Select
                    value={contactType}
                    onValueChange={(value: 'customer' | 'lead') => {
                      setContactType(value)
                      if (value === 'customer') {
                        setValue('lead', null)
                      } else {
                        setValue('customer', null)
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="customer">Customer</SelectItem>
                      <SelectItem value="lead">Lead</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {contactType === 'customer' ? (
                  <div className="space-y-2">
                    <Label>Customer *</Label>
                    <Select
                      defaultValue={preselectedCustomer || undefined}
                      onValueChange={(value) => setValue('customer', Number(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.id} value={String(customer.id)}>
                            {customer.name} {customer.company && `(${customer.company})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label>Lead *</Label>
                    <Select
                      defaultValue={preselectedLead || undefined}
                      onValueChange={(value) => setValue('lead', Number(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select lead" />
                      </SelectTrigger>
                      <SelectContent>
                        {leads.map((lead) => (
                          <SelectItem key={lead.id} value={String(lead.id)}>
                            {lead.name} {lead.company && `(${lead.company})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="interaction_type">Type *</Label>
                  <Select
                    defaultValue="note"
                    onValueChange={(value) => setValue('interaction_type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="call">Phone Call</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="meeting">Meeting</SelectItem>
                      <SelectItem value="note">Note</SelectItem>
                      <SelectItem value="task">Task</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input id="subject" {...register('subject')} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="scheduled_at">Scheduled At (optional)</Label>
                  <Input
                    id="scheduled_at"
                    type="datetime-local"
                    {...register('scheduled_at')}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes *</Label>
                <Textarea
                  id="notes"
                  {...register('notes')}
                  rows={5}
                  placeholder="Describe the interaction..."
                />
                {errors.notes && (
                  <p className="text-sm text-destructive">{errors.notes.message}</p>
                )}
              </div>

              <div className="flex justify-end gap-4">
                <Button type="button" variant="outline" asChild>
                  <Link href="/interactions">Cancel</Link>
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Creating...' : 'Create Interaction'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AuthLayout>
  )
}
