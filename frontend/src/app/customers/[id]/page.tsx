'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { customerService, interactionService } from '@/lib/services'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import type { Customer, Interaction } from '@/lib/types'

const customerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().optional(),
  company: z.string().optional(),
  status: z.string(),
  notes: z.string().optional(),
  address: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  industry: z.string().optional(),
  annual_revenue: z.number().optional().nullable(),
})

type CustomerFormData = z.infer<typeof customerSchema>

export default function CustomerDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [interactions, setInteractions] = useState<Interaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const customerId = Number(params.id)

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [customerData, interactionsData] = await Promise.all([
          customerService.getById(customerId),
          interactionService.getAll({ customer: customerId }),
        ])
        setCustomer(customerData)
        setInteractions(interactionsData.results)
        reset({
          name: customerData.name,
          email: customerData.email,
          phone: customerData.phone || '',
          company: customerData.company || '',
          status: customerData.status,
          notes: customerData.notes || '',
          address: customerData.address || '',
          website: customerData.website || '',
          industry: customerData.industry || '',
          annual_revenue: customerData.annual_revenue,
        })
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load customer.',
        })
        router.push('/customers')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [customerId])

  const onSubmit = async (data: CustomerFormData) => {
    setIsSaving(true)
    try {
      await customerService.update(customerId, data)
      toast({
        title: 'Customer updated',
        description: 'The customer has been successfully updated.',
      })
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to update customer.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this customer?')) return

    try {
      await customerService.delete(customerId)
      toast({
        title: 'Customer deleted',
        description: 'The customer has been successfully deleted.',
      })
      router.push('/customers')
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete customer.',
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

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/customers">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{customer?.name}</h1>
              <p className="text-muted-foreground">{customer?.company}</p>
            </div>
          </div>
          <Button variant="destructive" onClick={handleDelete}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Customer
          </Button>
        </div>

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
                <CardTitle>Customer Information</CardTitle>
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
                      <Label htmlFor="status">Status</Label>
                      <Select
                        defaultValue={customer?.status}
                        onValueChange={(value) => setValue('status', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="prospect">Prospect</SelectItem>
                          <SelectItem value="churned">Churned</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="industry">Industry</Label>
                      <Input id="industry" {...register('industry')} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="website">Website</Label>
                      <Input id="website" placeholder="https://" {...register('website')} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="annual_revenue">Annual Revenue</Label>
                      <Input
                        id="annual_revenue"
                        type="number"
                        {...register('annual_revenue', { valueAsNumber: true })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea id="address" {...register('address')} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea id="notes" {...register('notes')} rows={4} />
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
                  <Link href={`/interactions/new?customer=${customerId}`}>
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
