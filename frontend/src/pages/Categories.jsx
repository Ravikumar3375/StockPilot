import ResourcePage from '../components/ResourcePage'
const fields = [
  { key: 'name', label: 'Category name', minLength: 2, maxLength: 100 },
  { key: 'description', label: 'Description', optional: true, multiline: true, maxLength: 500 },
]
export default function Categories({ currentUser }) {
  const admin = currentUser?.role === 'ADMIN'
  return <ResourcePage title="Categories" subtitle="Organise your catalogue with clear product categories." endpoint="/categories/" fields={fields} canCreate={admin} canEdit={admin} canDelete={admin} updateMethod="put" />
}
