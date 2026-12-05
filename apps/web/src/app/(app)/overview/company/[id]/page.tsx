import { CompanyScreen } from '@/components/CompanyScreen';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CompanyScreen id={(await params).id} />;
}
