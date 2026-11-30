import { Clock, Receipt, Users } from 'lucide-react'
import { OrdersPage } from './OrdersPage'
import { SchedulerPage } from './SchedulerPage'
import { UsersPage } from './UsersPage'

/** The pages in sidebar order; any other path opens the first one. */
export const ROUTES = [
  { path: '/users', label: 'Users', icon: Users, page: UsersPage },
  { path: '/orders', label: 'Orders', icon: Receipt, page: OrdersPage },
  { path: '/scheduler', label: 'Scheduler', icon: Clock, page: SchedulerPage },
] as const

export const HOME = ROUTES[0].path
