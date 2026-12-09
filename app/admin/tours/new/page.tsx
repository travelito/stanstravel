import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { createTour } from "@/app/admin/tours/actions";
import { TourForm } from "@/components/admin/TourForm";

export default function NewTourPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-10 sm:px-8 sm:py-12">
      <AdminBackLink href="/admin/tours" label="Все туры" />
      <h1 className="font-display text-2xl mb-8">Новый тур</h1>
      <TourForm action={createTour} error={searchParams.error} />
    </div>
  );
}
