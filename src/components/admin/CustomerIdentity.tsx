import type { AdminCustomer } from '@/lib/api'
import { formatPhone, initials } from '@/lib/customer'

export function CustomerIdentity({ customer }: { customer: AdminCustomer }) {
  return (
    <>
      <span className="customer-initials" aria-hidden="true">
        {initials(customer.name)}
      </span>
      <div className="customer-data">
        <strong>{customer.name}</strong>
        <span>{formatPhone(customer.phone)}</span>
      </div>
    </>
  )
}
