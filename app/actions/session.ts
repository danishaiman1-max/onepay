'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getMemberships, getSession } from '@/lib/tenant'

const cookieBase = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/' }

export async function setLocale(locale: string) {
  const value = locale === 'ms' ? 'ms' : 'en'
  ;(await cookies()).set('locale', value, { ...cookieBase, maxAge: 60 * 60 * 24 * 365 })
  const { supabase, user } = await getSession()
  if (user) await supabase.from('profiles').update({ locale: value }).eq('id', user.id)
  revalidatePath('/', 'layout')
}

export async function switchBusiness(businessId: string) {
  const id = z.string().uuid().safeParse(businessId)
  if (!id.success) return
  const memberships = await getMemberships()
  if (!memberships.some((m) => m.business_id === id.data)) return
  ;(await cookies()).set('biz', id.data, { ...cookieBase, maxAge: 60 * 60 * 24 * 180 })
  revalidatePath('/dashboard', 'layout')
  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  ;(await cookies()).delete('biz')
  redirect('/')
}
