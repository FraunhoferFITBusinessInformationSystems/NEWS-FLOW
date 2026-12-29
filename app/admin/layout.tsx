/** Shared spacing below the application header. */
export default function AdminLayout({
	children,
}: { children: React.ReactNode }) {
	return <div className="pt-6">{children}</div>;
}
