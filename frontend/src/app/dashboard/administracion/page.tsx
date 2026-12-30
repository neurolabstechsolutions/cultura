'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import {
  Building2,
  Users,
  Tags,
  Plus,
  Search,
  Loader2,
} from 'lucide-react';
import { Rol, TipoBien } from '@/types/api';
import { cn } from '@/lib/utils';

interface Sede {
  id: string;
  codigo: string;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  responsableNombre: string | null;
  isActive: boolean;
  _count?: {
    bienes: number;
  };
}

interface Usuario {
  id: string;
  nombreCompleto: string;
  numeroDocumento: string;
  email: string;
  rol: Rol;
  cargo: string | null;
  dependencia: string | null;
  telefono: string | null;
  isActive: boolean;
}

interface CategoriaItem {
  id: string;
  nombre: string;
  descripcion: string | null;
  tipoBien: TipoBien;
  vidaUtilMeses: number;
  codigoContable: string | null;
  isActive: boolean;
}

export default function AdministracionPage() {
  const [tab, setTab] = useState<'sedes' | 'categorias' | 'usuarios'>('sedes');
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [categorias, setCategorias] = useState<CategoriaItem[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  const [modalCatOpen, setModalCatOpen] = useState<boolean>(false);
  const [guardandoCat, setGuardandoCat] = useState<boolean>(false);
  const [formCat, setFormCat] = useState({
    nombre: '',
    descripcion: '',
    tipoBien: 'DEVOLUTIVO' as TipoBien,
    vidaUtilMeses: 60,
    codigoContable: '',
  });

  const [modalSedeOpen, setModalSedeOpen] = useState<boolean>(false);
  const [guardandoSede, setGuardandoSede] = useState<boolean>(false);
  const [formSede, setFormSede] = useState({
    codigo: '',
    nombre: '',
    direccion: '',
    telefono: '',
    responsableNombre: '',
  });

  const [modalUserOpen, setModalUserOpen] = useState<boolean>(false);
  const [guardandoUser, setGuardandoUser] = useState<boolean>(false);
  const [formUser, setFormUser] = useState({
    nombreCompleto: '',
    numeroDocumento: '',
    email: '',
    password: '',
    rol: 'CUENTADANTE' as Rol,
    cargo: '',
    dependencia: '',
    telefono: '',
  });

  useEffect(() => {
    cargarDatos();
  }, [tab]);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      if (tab === 'sedes') {
        const res = await api.get<Sede[]>('/sedes');
        setSedes(res || []);
      } else if (tab === 'categorias') {
        const res = await api.get<CategoriaItem[]>('/categorias');
        setCategorias(res || []);
      } else {
        const res = await api.get<{ data: Usuario[] }>('/usuarios?limit=100');
        setUsuarios(res?.data || []);
      }
    } catch (err) {
      console.error('Error cargando datos administrativos:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCat.nombre.trim()) {
      alert('El nombre de la categoría es obligatorio.');
      return;
    }

    setGuardandoCat(true);
    try {
      await api.post('/categorias', {
        nombre: formCat.nombre.trim(),
        descripcion: formCat.descripcion.trim() || undefined,
        tipoBien: formCat.tipoBien,
        vidaUtilMeses: formCat.tipoBien === 'DEVOLUTIVO' ? Number(formCat.vidaUtilMeses || 0) : 0,
        codigoContable: formCat.codigoContable.trim() || undefined,
      });
      setModalCatOpen(false);
      setFormCat({
        nombre: '',
        descripcion: '',
        tipoBien: 'DEVOLUTIVO',
        vidaUtilMeses: 60,
        codigoContable: '',
      });
      cargarDatos();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error desconocido';
      alert(`Error al registrar categoría: ${msg}`);
    } finally {
      setGuardandoCat(false);
    }
  };

  const handleCrearSede = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSede.nombre.trim() || !formSede.codigo.trim()) {
      alert('El nombre y el código de la sede son obligatorios.');
      return;
    }

    setGuardandoSede(true);
    try {
      await api.post('/sedes', {
        codigo: formSede.codigo.trim().toUpperCase(),
        nombre: formSede.nombre.trim(),
        direccion: formSede.direccion.trim() || undefined,
        telefono: formSede.telefono.trim() || undefined,
        responsableNombre: formSede.responsableNombre.trim() || undefined,
      });
      setModalSedeOpen(false);
      setFormSede({ codigo: '', nombre: '', direccion: '', telefono: '', responsableNombre: '' });
      cargarDatos();
    } catch (err: any) {
      alert(`Error al registrar la sede: ${err.message}`);
    } finally {
      setGuardandoSede(false);
    }
  };

  const handleCrearUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formUser.nombreCompleto.trim() ||
      !formUser.numeroDocumento.trim() ||
      !formUser.email.trim() ||
      !formUser.password
    ) {
      alert('Nombre, documento, correo electrónico y contraseña son obligatorios.');
      return;
    }

    setGuardandoUser(true);
    try {
      await api.post('/usuarios', {
        nombreCompleto: formUser.nombreCompleto.trim(),
        numeroDocumento: formUser.numeroDocumento.trim(),
        email: formUser.email.trim().toLowerCase(),
        password: formUser.password,
        rol: formUser.rol,
        cargo: formUser.cargo.trim() || undefined,
        dependencia: formUser.dependencia.trim() || undefined,
        telefono: formUser.telefono.trim() || undefined,
      });
      setModalUserOpen(false);
      setFormUser({
        nombreCompleto: '',
        numeroDocumento: '',
        email: '',
        password: '',
        rol: 'CUENTADANTE',
        cargo: '',
        dependencia: '',
        telefono: '',
      });
      cargarDatos();
    } catch (err: any) {
      alert(`Error al registrar usuario: ${err.message}`);
    } finally {
      setGuardandoUser(false);
    }
  };

  const filteredSedes = sedes.filter(
    (s) =>
      s.nombre.toLowerCase().includes(search.toLowerCase()) ||
      s.codigo.toLowerCase().includes(search.toLowerCase()),
  );

  const filteredCategorias = categorias.filter(
    (c) =>
      c.nombre.toLowerCase().includes(search.toLowerCase()) ||
      c.tipoBien.toLowerCase().includes(search.toLowerCase()),
  );

  const filteredUsuarios = usuarios.filter(
    (u) =>
      u.nombreCompleto.toLowerCase().includes(search.toLowerCase()) ||
      u.numeroDocumento.includes(search) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  const getRolBadge = (rol: Rol) => {
    switch (rol) {
      case 'SUPER_ADMIN':
        return <Badge variant="default">SUPER_ADMIN</Badge>;
      case 'ALMACENISTA':
        return <Badge variant="info">ALMACENISTA</Badge>;
      case 'AUDITOR':
        return <Badge variant="cultural">AUDITOR</Badge>;
      case 'CUENTADANTE':
        return <Badge variant="success">CUENTADANTE</Badge>;
      default:
        return <Badge variant="neutral">{rol}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <section className="surface-1 rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#999999] tracking-[0.04em]">
                GOBERNANZA Y CONTROL DE ACCESO
              </span>
              <span className="text-white/25" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-white">
                CONTROL RBAC
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.04em] mt-1">
              Sedes, Categorías y Cuentadantes
            </h1>
            <p className="text-[14px] text-[#999999] mt-1">
              Administración de sedes territoriales, clasificación normativa de bienes y funcionarios del sistema.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              if (tab === 'sedes') setModalSedeOpen(true);
              else if (tab === 'categorias') setModalCatOpen(true);
              else setModalUserOpen(true);
            }}
            icon={<Plus className="w-4 h-4" aria-hidden="true" />}
          >
            {tab === 'sedes'
              ? 'Nueva Sede Territorial'
              : tab === 'categorias'
                ? 'Nueva Categoría'
                : 'Nuevo Cuentadante'}
          </Button>
        </div>
      </section>

      <section className="surface-1 rounded-[20px] overflow-hidden">
        {/* Tabs Framer: canvas -> surface-2 (#1F1F1F) con indicador de selección #0099FF */}
        <div className="p-4 sm:p-5 border-b border-white/[0.12] bg-[#000000]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div role="tablist" aria-label="Catálogos administrativos" className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'sedes'}
              onClick={() => {
                setTab('sedes');
                setSearch('');
              }}
              className={cn(
                'px-4 py-2 font-medium rounded-full transition-colors flex items-center gap-2 shrink-0',
                tab === 'sedes'
                  ? 'bg-[#1F1F1F] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                  : 'bg-[#000000] text-[#999999] hover:text-white'
              )}
            >
              {tab === 'sedes' && <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />}
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sedes ({sedes.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'categorias'}
              onClick={() => {
                setTab('categorias');
                setSearch('');
              }}
              className={cn(
                'px-4 py-2 font-medium rounded-full transition-colors flex items-center gap-2 shrink-0',
                tab === 'categorias'
                  ? 'bg-[#1F1F1F] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                  : 'bg-[#000000] text-[#999999] hover:text-white'
              )}
            >
              {tab === 'categorias' && <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />}
              <Tags className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Categorías ({categorias.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'usuarios'}
              onClick={() => {
                setTab('usuarios');
                setSearch('');
              }}
              className={cn(
                'px-4 py-2 font-medium rounded-full transition-colors flex items-center gap-2 shrink-0',
                tab === 'usuarios'
                  ? 'bg-[#1F1F1F] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                  : 'bg-[#000000] text-[#999999] hover:text-white'
              )}
            >
              {tab === 'usuarios' && <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />}
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cuentadantes ({usuarios.length})</span>
            </button>
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="admin-search" className="visually-hidden">Buscar en catálogo</label>
            <Search className="w-4 h-4 text-[#999999] absolute left-3.5 top-2.5" aria-hidden="true" />
            <input
              id="admin-search"
              type="text"
              placeholder={
                tab === 'sedes'
                  ? 'Buscar sede por código o nombre...'
                  : tab === 'categorias'
                    ? 'Buscar categoría o tipo...'
                    : 'Buscar funcionario por nombre o CC...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2 bg-[#141414] border border-white/[0.12] rounded-[10px] text-[13px] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
            />
          </div>
        </div>

        {/* TAB 1: SEDES */}
        {tab === 'sedes' && (
          <div>
            {loading ? (
              <div className="p-16 text-center text-[#999999] flex flex-col items-center justify-center gap-2.5">
                <Loader2 className="w-7 h-7 animate-spin text-[#0099FF]" aria-hidden="true" />
                <p className="text-xs font-mono text-white">Cargando catálogo territorial...</p>
              </div>
            ) : filteredSedes.length === 0 ? (
              <div className="p-12 text-center text-[#999999] text-sm">
                No se encontraron sedes con los criterios ingresados.
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-white/[0.12]">
                  {filteredSedes.map((s) => (
                    <div key={s.id} className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-white text-xs">{s.codigo}</span>
                          <p className="text-sm font-medium text-white">{s.nombre}</p>
                        </div>
                        <Badge variant={s.isActive ? 'success' : 'neutral'}>
                          {s.isActive ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#999999]">{s.direccion || 'Sin dirección registrada'}</p>
                      <p className="text-xs text-[#999999]">
                        Responsable: {s.responsableNombre || 'Sin asignar'} &bull; Bienes: {s._count?.bienes ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
                <div tabIndex={0} role="region" aria-label="Tabla de sedes territoriales" className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-[13px] border-collapse">
                    <caption className="visually-hidden">Sedes territoriales registradas</caption>
                    <thead className="bg-[#000000]/60 border-b border-white/[0.12] text-[#999999] font-medium font-mono text-[11px] uppercase">
                      <tr>
                        <th scope="col" className="px-5 py-3.5">Código Sede</th>
                        <th scope="col" className="px-5 py-3.5">Nombre Oficial</th>
                        <th scope="col" className="px-5 py-3.5">Dirección Física</th>
                        <th scope="col" className="px-5 py-3.5">Teléfono</th>
                        <th scope="col" className="px-5 py-3.5">Director / Responsable</th>
                        <th scope="col" className="px-5 py-3.5 text-center">Bienes</th>
                        <th scope="col" className="px-5 py-3.5 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.12]">
                      {filteredSedes.map((s) => (
                        <tr key={s.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                          <th scope="row" className="px-5 py-3 font-mono font-semibold text-white text-xs">{s.codigo}</th>
                          <td className="px-5 py-3 font-medium text-white">{s.nombre}</td>
                          <td className="px-5 py-3 text-[#999999]">{s.direccion || 'No registrada'}</td>
                          <td className="px-5 py-3 font-mono text-[#999999]">{s.telefono || 'N/A'}</td>
                          <td className="px-5 py-3 text-white">{s.responsableNombre || 'Sin asignar'}</td>
                          <td className="px-5 py-3 text-center font-mono font-semibold text-white">
                            {s._count?.bienes ?? '-'}
                          </td>
                          <td className="px-5 py-3 text-center">
                            <Badge variant={s.isActive ? 'success' : 'neutral'}>
                              {s.isActive ? 'Activa' : 'Inactiva'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: CATEGORÍAS */}
        {tab === 'categorias' && (
          <div>
            {loading ? (
              <div className="p-16 text-center text-[#999999] flex flex-col items-center justify-center gap-2.5">
                <Loader2 className="w-7 h-7 animate-spin text-[#0099FF]" aria-hidden="true" />
                <p className="text-xs font-mono text-white">Cargando catálogo de categorías...</p>
              </div>
            ) : filteredCategorias.length === 0 ? (
              <div className="p-12 text-center text-[#999999] text-sm">
                No hay categorías registradas aún.
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-white/[0.12]">
                  {filteredCategorias.map((c) => (
                    <div key={c.id} className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-white">{c.nombre}</p>
                        <Badge variant={c.tipoBien === 'CULTURAL' ? 'cultural' : 'default'}>{c.tipoBien}</Badge>
                      </div>
                      <p className="text-xs text-[#999999]">{c.descripcion || 'Sin descripción'}</p>
                      <p className="text-xs font-mono text-[#999999]">
                        Código: {c.codigoContable || 'N/A'} &bull; Vida útil: {c.vidaUtilMeses} meses
                      </p>
                    </div>
                  ))}
                </div>
                <div tabIndex={0} role="region" aria-label="Tabla de categorías normativas" className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-[13px] border-collapse">
                    <caption className="visually-hidden">Categorías normativas de bienes</caption>
                    <thead className="bg-[#000000]/60 border-b border-white/[0.12] text-[#999999] font-medium font-mono text-[11px] uppercase">
                      <tr>
                        <th scope="col" className="px-5 py-3.5">Nombre de Categoría</th>
                        <th scope="col" className="px-5 py-3.5">Tipo Normativo</th>
                        <th scope="col" className="px-5 py-3.5">Código Contable</th>
                        <th scope="col" className="px-5 py-3.5 text-center">Vida Útil (Meses)</th>
                        <th scope="col" className="px-5 py-3.5">Descripción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.12]">
                      {filteredCategorias.map((c) => (
                        <tr key={c.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                          <th scope="row" className="px-5 py-3 font-medium text-white">{c.nombre}</th>
                          <td className="px-5 py-3">
                            <Badge variant={c.tipoBien === 'CULTURAL' ? 'cultural' : 'default'}>{c.tipoBien}</Badge>
                          </td>
                          <td className="px-5 py-3 font-mono text-[#999999]">{c.codigoContable || 'N/A'}</td>
                          <td className="px-5 py-3 text-center font-mono text-white">{c.vidaUtilMeses}</td>
                          <td className="px-5 py-3 text-[#999999]">{c.descripcion || 'Sin descripción'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: USUARIOS / CUENTADANTES */}
        {tab === 'usuarios' && (
          <div>
            {loading ? (
              <div className="p-16 text-center text-[#999999] flex flex-col items-center justify-center gap-2.5">
                <Loader2 className="w-7 h-7 animate-spin text-[#0099FF]" aria-hidden="true" />
                <p className="text-xs font-mono text-white">Cargando catálogo de funcionarios...</p>
              </div>
            ) : filteredUsuarios.length === 0 ? (
              <div className="p-12 text-center text-[#999999] text-sm">
                No se encontraron usuarios con los criterios ingresados.
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-white/[0.12]">
                  {filteredUsuarios.map((u) => (
                    <div key={u.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{u.nombreCompleto}</p>
                          <p className="text-xs font-mono text-[#999999] truncate">{u.email}</p>
                        </div>
                        {getRolBadge(u.rol)}
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#999999]">
                        <span className="font-mono">CC {u.numeroDocumento}</span>
                        <span>{u.isActive ? 'Habilitado' : 'Deshabilitado'}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div tabIndex={0} role="region" aria-label="Tabla de cuentadantes y usuarios" className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-[13px] border-collapse">
                    <caption className="visually-hidden">Funcionarios y cuentadantes con acceso RBAC</caption>
                    <thead className="bg-[#000000]/60 border-b border-white/[0.12] text-[#999999] font-medium font-mono text-[11px] uppercase">
                      <tr>
                        <th scope="col" className="px-5 py-3.5">Funcionario / Cuentadante</th>
                        <th scope="col" className="px-5 py-3.5">Documento (CC)</th>
                        <th scope="col" className="px-5 py-3.5">Correo Institucional</th>
                        <th scope="col" className="px-5 py-3.5">Rol RBAC</th>
                        <th scope="col" className="px-5 py-3.5">Cargo y Dependencia</th>
                        <th scope="col" className="px-5 py-3.5 text-center">Condición</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.12]">
                      {filteredUsuarios.map((u) => (
                        <tr key={u.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                          <th scope="row" className="px-5 py-3 font-medium text-white">
                            {u.nombreCompleto}
                            {u.telefono && (
                              <span className="block text-[11px] text-[#999999] font-mono font-normal">
                                Tel: {u.telefono}
                              </span>
                            )}
                          </th>
                          <td className="px-5 py-3 font-mono text-white font-semibold text-xs">{u.numeroDocumento}</td>
                          <td className="px-5 py-3 font-mono text-[#999999] text-xs">{u.email}</td>
                          <td className="px-5 py-3">{getRolBadge(u.rol)}</td>
                          <td className="px-5 py-3 text-white">
                            {u.cargo || 'Funcionario'}
                            {u.dependencia && (
                              <span className="block text-[11px] text-[#999999]">{u.dependencia}</span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-center">
                            <Badge variant={u.isActive ? 'success' : 'neutral'}>
                              {u.isActive ? 'Habilitado' : 'Deshabilitado'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Modal Nueva Sede */}
      <Modal
        isOpen={modalSedeOpen}
        onClose={() => setModalSedeOpen(false)}
        title="Crear Nueva Sede Territorial"
        description="Incorpore una nueva casa de cultura o centro formativo a la red patrimonial."
      >
        <form onSubmit={handleCrearSede} className="space-y-4 text-xs">
          <div>
            <label htmlFor="sede-codigo" className="block font-medium text-white mb-1.5">
              Código Único de la Sede *
            </label>
            <input
              id="sede-codigo"
              type="text"
              required
              placeholder="Ej: SEDE-NORTE, CC-COMUNA-3"
              value={formSede.codigo}
              onChange={(e) => setFormSede({ ...formSede, codigo: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] font-mono uppercase bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
            />
          </div>

          <div>
            <label htmlFor="sede-nombre" className="block font-medium text-white mb-1.5">
              Nombre Oficial de la Sede *
            </label>
            <input
              id="sede-nombre"
              type="text"
              required
              placeholder="Ej: Casa de la Cultura San Fernando"
              value={formSede.nombre}
              onChange={(e) => setFormSede({ ...formSede, nombre: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
            />
          </div>

          <div>
            <label htmlFor="sede-dir" className="block font-medium text-white mb-1.5">
              Dirección Física
            </label>
            <input
              id="sede-dir"
              type="text"
              placeholder="Ej: Carrera 24 # 35-10"
              value={formSede.direccion}
              onChange={(e) => setFormSede({ ...formSede, direccion: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sede-tel" className="block font-medium text-white mb-1.5">Teléfono</label>
              <input
                id="sede-tel"
                type="text"
                placeholder="Ej: 6067341200"
                value={formSede.telefono}
                onChange={(e) => setFormSede({ ...formSede, telefono: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
            <div>
              <label htmlFor="sede-resp" className="block font-medium text-white mb-1.5">Director / Responsable</label>
              <input
                id="sede-resp"
                type="text"
                placeholder="Nombre del director"
                value={formSede.responsableNombre}
                onChange={(e) => setFormSede({ ...formSede, responsableNombre: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.12]">
            <Button type="button" variant="secondary" size="sm" onClick={() => setModalSedeOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={guardandoSede} size="sm">
              {guardandoSede ? 'Guardando...' : 'Guardar Sede'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Nueva Categoría */}
      <Modal
        isOpen={modalCatOpen}
        onClose={() => setModalCatOpen(false)}
        title="Crear Nueva Categoría de Activos"
        description="Defina una categoría Devolutiva, de Consumo o de Patrimonio Cultural."
      >
        <form onSubmit={handleCrearCategoria} className="space-y-4 text-xs">
          <div>
            <label htmlFor="cat-nombre" className="block font-medium text-white mb-1.5">
              Nombre de la Categoría *
            </label>
            <input
              id="cat-nombre"
              type="text"
              required
              placeholder="Ej: Instrumentos de Cuerda, Obras Pictóricas"
              value={formCat.nombre}
              onChange={(e) => setFormCat({ ...formCat, nombre: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-tipo" className="block font-medium text-white mb-1.5">
                Clasificación Normativa *
              </label>
              <select
                id="cat-tipo"
                value={formCat.tipoBien}
                onChange={(e) => setFormCat({ ...formCat, tipoBien: e.target.value as TipoBien })}
                className="w-full px-3 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white focus-visible:outline-none focus-visible:border-[#0099FF]"
              >
                <option value="DEVOLUTIVO">DEVOLUTIVO (Activo fijo)</option>
                <option value="CONSUMO">CONSUMO (Insumo fungible)</option>
                <option value="CULTURAL">CULTURAL (Patrimonio)</option>
              </select>
            </div>

            <div>
              <label htmlFor="cat-vida" className="block font-medium text-white mb-1.5">
                Vida Útil (Meses)
              </label>
              <input
                id="cat-vida"
                type="number"
                min={0}
                disabled={formCat.tipoBien !== 'DEVOLUTIVO'}
                value={formCat.tipoBien === 'DEVOLUTIVO' ? formCat.vidaUtilMeses : 0}
                onChange={(e) => setFormCat({ ...formCat, vidaUtilMeses: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] font-mono bg-[#000000] text-white disabled:opacity-50 focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-codigo" className="block font-medium text-white mb-1.5">
                Código Contable
              </label>
              <input
                id="cat-codigo"
                type="text"
                placeholder="Ej: 167001"
                value={formCat.codigoContable}
                onChange={(e) => setFormCat({ ...formCat, codigoContable: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] font-mono bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>

            <div>
              <label htmlFor="cat-desc" className="block font-medium text-white mb-1.5">
                Descripción
              </label>
              <input
                id="cat-desc"
                type="text"
                placeholder="Descripción breve"
                value={formCat.descripcion}
                onChange={(e) => setFormCat({ ...formCat, descripcion: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.12]">
            <Button type="button" variant="secondary" size="sm" onClick={() => setModalCatOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={guardandoCat} size="sm">
              {guardandoCat ? 'Guardando...' : 'Guardar Categoría'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Nuevo Usuario */}
      <Modal
        isOpen={modalUserOpen}
        onClose={() => setModalUserOpen(false)}
        title="Registrar Usuario Institucional"
        description="Cree una cuenta para cuentadantes, almacenistas, auditores o administradores."
      >
        <form onSubmit={handleCrearUsuario} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="user-nombre" className="block font-medium text-white mb-1.5">
                Nombres y Apellidos Completos *
              </label>
              <input
                id="user-nombre"
                type="text"
                required
                placeholder="Ej: María José Gómez"
                value={formUser.nombreCompleto}
                onChange={(e) => setFormUser({ ...formUser, nombreCompleto: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>

            <div>
              <label htmlFor="user-doc" className="block font-medium text-white mb-1.5">
                Cédula / N° Documento *
              </label>
              <input
                id="user-doc"
                type="text"
                required
                placeholder="Ej: 1098765432"
                value={formUser.numeroDocumento}
                onChange={(e) => setFormUser({ ...formUser, numeroDocumento: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] font-mono bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="user-email" className="block font-medium text-white mb-1.5">
                Correo Electrónico Oficial *
              </label>
              <input
                id="user-email"
                type="email"
                required
                placeholder="usuario@cultura.gov.co"
                value={formUser.email}
                onChange={(e) => setFormUser({ ...formUser, email: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>

            <div>
              <label htmlFor="user-pass" className="block font-medium text-white mb-1.5">
                Contraseña Temporal *
              </label>
              <input
                id="user-pass"
                type="password"
                required
                minLength={6}
                placeholder="Mínimo 6 caracteres"
                value={formUser.password}
                onChange={(e) => setFormUser({ ...formUser, password: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="user-rol" className="block font-medium text-white mb-1.5">
                Rol en el Sistema (RBAC) *
              </label>
              <select
                id="user-rol"
                value={formUser.rol}
                onChange={(e) => setFormUser({ ...formUser, rol: e.target.value as Rol })}
                className="w-full px-3 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white focus-visible:outline-none focus-visible:border-[#0099FF]"
              >
                <option value="CUENTADANTE">CUENTADANTE (Custodio de Activos)</option>
                <option value="ALMACENISTA">ALMACENISTA (Operador General)</option>
                <option value="AUDITOR">AUDITOR (Control Interno)</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN (Acceso Total)</option>
              </select>
            </div>

            <div>
              <label htmlFor="user-tel" className="block font-medium text-white mb-1.5">
                Teléfono de Contacto
              </label>
              <input
                id="user-tel"
                type="text"
                placeholder="Ej: 3105551234"
                value={formUser.telefono}
                onChange={(e) => setFormUser({ ...formUser, telefono: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="user-cargo" className="block font-medium text-white mb-1.5">Cargo Oficial</label>
              <input
                id="user-cargo"
                type="text"
                placeholder="Ej: Docente de Música, Curador"
                value={formUser.cargo}
                onChange={(e) => setFormUser({ ...formUser, cargo: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>

            <div>
              <label htmlFor="user-dep" className="block font-medium text-white mb-1.5">Dependencia o Área</label>
              <input
                id="user-dep"
                type="text"
                placeholder="Ej: Escuela de Artes, Patrimonio"
                value={formUser.dependencia}
                onChange={(e) => setFormUser({ ...formUser, dependencia: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.12]">
            <Button type="button" variant="secondary" size="sm" onClick={() => setModalUserOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={guardandoUser} size="sm">
              {guardandoUser ? 'Registrando...' : 'Registrar Usuario'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
