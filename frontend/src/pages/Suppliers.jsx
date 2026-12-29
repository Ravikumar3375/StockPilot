import ResourcePage from '../components/ResourcePage'
const fields = [
  { key: 'name', label: 'Supplier name', minLength: 2, maxLength: 150 },
  { key: 'email', label: 'Email address', type: 'email', maxLength: 255 },
  { key: 'phone', label: 'Phone', optional: true, maxLength: 30 },
  { key: 'address', label: 'Address', optional: true, multiline: true, maxLength: 300 },
]
export default function Suppliers({ currentUser }) {
  const admin = currentUser?.role === 'ADMIN'
  return <ResourcePage title="Suppliers" subtitle="Maintain supplier contacts and business details." endpoint="/suppliers/" fields={fields} canCreate={admin} canEdit={admin} canDelete={admin} updateMethod="put" />
}
