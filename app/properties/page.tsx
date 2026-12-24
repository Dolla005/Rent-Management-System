"use client";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { Building2, Plus, Users, MapPin, Trash2 } from "lucide-react";

interface Property { id: string; name: string; address: string; type: string; tenants: { id: string }[] }

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch("/api/properties").then(r => r.json()).then(d => { setProperties(Array.isArray(d) ? d : []); setLoading(false); }); }, []);

  async function deleteProperty(id: string) {
    if (!confirm("Delete this property and all its tenants?")) return;
    await fetch(`/api/properties/${id}`, { method: "DELETE" });
    setProperties(prev => prev.filter(p => p.id !== id));
  }

  const typeLabel: Record<string, string> = { apartment: "Apartment", house: "House", commercial: "Commercial", land: "Land", other: "Other" };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div><h1 className="text-2xl font-bold text-slate-900">Properties</h1><p className="text-slate-500 mt-1">{properties.length} propert{properties.length === 1 ? "y" : "ies"}</p></div>
        <Link href="/properties/new" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"><Plus className="w-4 h-4" />Add property</Link>
      </div>
      {loading ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        : properties.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="font-semibold text-slate-700 mb-2">No properties yet</h3>
            <Link href="/properties/new" className="inline-flex items-center gap-2 bg-blue-600 text-white font-medium text-sm px-5 py-2.5 rounded-lg mt-4"><Plus className="w-4 h-4" />Add property</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {properties.map(p => (
              <div key={p.id} className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition-shadow group">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center"><Building2 className="w-5 h-5 text-blue-600" /></div>
                  <button onClick={() => deleteProperty(p.id)} aria-label={`Delete ${p.name}`} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-all"><Trash2 className="w-4 h-4" /></button>
                </div>
                <h3 className="font-semibold text-slate-900 text-lg mb-1">{p.name}</h3>
                <div className="flex items-center gap-1 text-slate-500 text-sm mb-3 min-w-0"><MapPin className="w-3.5 h-3.5 flex-shrink-0" /><span className="truncate">{p.address}</span></div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-sm text-slate-600"><Users className="w-4 h-4 text-slate-400" /><span>{p.tenants.length} active tenant{p.tenants.length !== 1 ? "s" : ""}</span></div>
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{typeLabel[p.type] || p.type}</span>
                </div>
                <Link href={`/properties/${p.id}`} className="block mt-3 text-center text-sm text-blue-600 font-medium">View details →</Link>
              </div>
            ))}
          </div>
        )}
    </DashboardLayout>
  );
}
