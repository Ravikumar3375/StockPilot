import ResourcePage from '../components/ResourcePage'
const fields = [
  { key: 'name', label: 'Customer name', minLength: 2, maxLength: 150 },
  { key: 'email', label: 'Email address', type: 'email', maxLength: 255 },
  { key: 'phone', label: 'Phone', optional: true, maxLength: 30 },
  { key: 'address', label: 'Address', optional: true, multiline: true, maxLength: 300 },
]
export default function Customers({ currentUser }) {
  const canCreate = ['ADMIN', 'MANAGER'].includes(currentUser?.role)
  return <ResourcePage title="Customers" subtitle="View customer records and contact information." endpoint="/customers/" fields={fields} canCreate={canCreate} />
}
