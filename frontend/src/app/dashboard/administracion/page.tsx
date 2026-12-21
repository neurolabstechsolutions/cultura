'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import {
  Building2,
  Users,
  Tags,
  Plus,
  Search,
  Loader2,
} from 'lucide-react';
import { Rol, TipoBien } from '@/types/api';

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

  // Modal Nueva Categoría
  const [modalCatOpen, setModalCatOpen] = useState<boolean>(false);
  const [guardandoCat, setGuardandoCat] = useState<boolean>(false);
  const [formCat, setFormCat] = useState({
    nombre: '',
    descripcion: '',
    tipoBien: 'DEVOLUTIVO' as TipoBien,
    vidaUtilMeses: 60,
    codigoContable: '',
  });

  // Modal Nueva Sede
  const [modalSedeOpen, setModalSedeOpen] = useState<boolean>(false);
  const [guardandoSede, setGuardandoSede] = useState<boolean>(false);
  const [formSede, setFormSede] = useState({
    codigo: '',
    nombre: '',
    direccion: '',
    telefono: '',
    responsableNombre: '',
  });

  // Modal Nuevo Usuario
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
        return (
          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-white">
            SUPER_ADMIN
          </span>
        );
      case 'ALMACENISTA':
        return (
          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-100 text-sky-900 border border-sky-300">
            ALMACENISTA
          </span>
        );
      case 'AUDITOR':
        return (
          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-100 text-purple-900 border border-purple-300">
            AUDITOR
          </span>
        );
      case 'CUENTADANTE':
        return (
          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
            CUENTADANTE
          </span>
        );
      default:
        return <span>{rol}</span>;
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Oficial */}
      <div className="bg-white border border-slate-200/80 rounded-lg p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                GOBERNANZA Y CONTROL DE ACCESO
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                CONTROL RBAC
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-1">
              Sedes Territoriales, Categorías y Cuentadantes
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Administración de sedes, clasificación normativa de bienes y usuarios del sistema.
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => {
              if (tab === 'sedes') setModalSedeOpen(true);
              else if (tab === 'categorias') setModalCatOpen(true);
              else setModalUserOpen(true);
            }}
            className="w-full md:w-auto bg-[#0B1528] hover:bg-[#162744] text-white font-medium text-xs h-9 shrink-0"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            {tab === 'sedes'
              ? 'Nueva Sede Territorial'
              : tab === 'categorias'
                ? 'Nueva Categoría'
                : 'Nuevo Usuario Institucional'}
          </Button>
        </div>
      </div>

      {/* Terminal de Administración */}
      <div className="bg-white border border-slate-200/80 rounded-lg overflow-hidden">
        {/* Barra Superior Integrada: Pestañas y Filtro */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            <button
              onClick={() => {
                setTab('sedes');
                setSearch('');
              }}
              className={`px-3 py-1.5 font-semibold rounded transition-all flex items-center gap-2 shrink-0 ${
                tab === 'sedes'
                  ? 'bg-[#0B1528] text-white'
                  : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Sedes ({sedes.length})
            </button>

            <button
              onClick={() => {
                setTab('categorias');
                setSearch('');
              }}
              className={`px-3 py-1.5 font-semibold rounded transition-all flex items-center gap-2 shrink-0 ${
                tab === 'categorias'
                  ? 'bg-[#0B1528] text-white'
                  : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Tags className="w-3.5 h-3.5" />
              Categorías ({categorias.length})
            </button>

            <button
              onClick={() => {
                setTab('usuarios');
                setSearch('');
              }}
              className={`px-3 py-1.5 font-semibold rounded transition-all flex items-center gap-2 shrink-0 ${
                tab === 'usuarios'
                  ? 'bg-[#0B1528] text-white'
                  : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Usuarios ({usuarios.length})
            </button>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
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
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* TAB 1: SEDES */}
        {tab === 'sedes' && (
          <div>
            {loading ? (
              <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
                <p className="text-xs font-semibold text-slate-800">Cargando catálogo territorial...</p>
              </div>
            ) : filteredSedes.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No se encontraron sedes con los criterios ingresados.
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-slate-100">
                  {filteredSedes.map((s) => (
                    <div key={s.id} className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-slate-900 text-xs">{s.codigo}</span>
                          <p className="text-sm font-semibold text-slate-900">{s.nombre}</p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            s.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {s.isActive ? 'Activa' : 'Inactiva'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{s.direccion || 'Sin dirección registrada'}</p>
                      <p className="text-[11px] text-slate-500">
                        Responsable: {s.responsableNombre || 'Sin asignar'} &bull; Bienes: {s._count?.bienes ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                      <tr>
                        <th className="px-4 py-3">Código Sede</th>
                        <th className="px-4 py-3">Nombre Oficial</th>
                        <th className="px-4 py-3">Dirección Física</th>
                        <th className="px-4 py-3">Teléfono</th>
                        <th className="px-4 py-3">Director / Responsable</th>
                        <th className="px-4 py-3 text-center">Bienes Asignados</th>
                        <th className="px-4 py-3 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSedes.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-900">{s.codigo}</td>
                          <td className="px-4 py-2.5 font-medium text-slate-900">{s.nombre}</td>
                          <td className="px-4 py-2.5 text-slate-600">{s.direccion || 'No registrada'}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{s.telefono || 'N/A'}</td>
                          <td className="px-4 py-2.5 text-slate-700">{s.responsableNombre || 'Sin asignar'}</td>
                          <td className="px-4 py-2.5 text-center font-mono font-bold text-slate-800">
                            {s._count?.bienes ?? '-'}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {s.isActive ? (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Activa
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                Inactiva
                              </span>
                            )}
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
              <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
                <p className="text-xs font-semibold text-slate-800">Cargando catálogo de categorías...</p>
              </div>
            ) : filteredCategorias.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No hay categorías registradas aún. Cree la primera con el botón &ldquo;Nueva Categoría&rdquo;.
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-slate-100">
                  {filteredCategorias.map((c) => (
                    <div key={c.id} className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{c.nombre}</p>
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 shrink-0">
                          {c.tipoBien}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{c.descripcion || 'Sin descripción'}</p>
                      <p className="text-[11px] font-mono text-slate-500">
                        Código: {c.codigoContable || 'N/A'} &bull; Vida útil: {c.vidaUtilMeses} meses
                      </p>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                      <tr>
                        <th className="px-4 py-3">Nombre de Categoría</th>
                        <th className="px-4 py-3">Tipo Normativo</th>
                        <th className="px-4 py-3">Código Contable</th>
                        <th className="px-4 py-3 text-center">Vida Útil (Meses)</th>
                        <th className="px-4 py-3">Descripción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCategorias.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-2.5 font-semibold text-slate-900">{c.nombre}</td>
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-800">{c.tipoBien}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{c.codigoContable || 'N/A'}</td>
                          <td className="px-4 py-2.5 text-center font-mono text-slate-800">{c.vidaUtilMeses}</td>
                          <td className="px-4 py-2.5 text-slate-600">{c.descripcion || 'Sin descripción'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: USUARIOS */}
        {tab === 'usuarios' && (
          <div>
            {loading ? (
              <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
                <p className="text-xs font-semibold text-slate-800">Cargando catálogo de funcionarios...</p>
              </div>
            ) : filteredUsuarios.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No se encontraron usuarios con los criterios ingresados.
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-slate-100">
                  {filteredUsuarios.map((u) => (
                    <div key={u.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{u.nombreCompleto}</p>
                          <p className="text-[11px] font-mono text-slate-600 truncate">{u.email}</p>
                        </div>
                        {getRolBadge(u.rol)}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono">CC {u.numeroDocumento}</span>
                        <span>{u.isActive ? 'Habilitado' : 'Deshabilitado'}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                      <tr>
                        <th className="px-4 py-3">Funcionario / Cuentadante</th>
                        <th className="px-4 py-3">Documento (CC)</th>
                        <th className="px-4 py-3">Correo Institucional</th>
                        <th className="px-4 py-3">Rol RBAC</th>
                        <th className="px-4 py-3">Cargo y Dependencia</th>
                        <th className="px-4 py-3 text-center">Condición</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsuarios.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {u.nombreCompleto}
                            {u.telefono && (
                              <span className="block text-[10px] text-slate-400 font-mono">
                                Tel: {u.telefono}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-800 font-bold">{u.numeroDocumento}</td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">{u.email}</td>
                          <td className="px-4 py-2.5">{getRolBadge(u.rol)}</td>
                          <td className="px-4 py-2.5 text-slate-700">
                            {u.cargo || 'Funcionario'}
                            {u.dependencia && (
                              <span className="block text-[10px] text-slate-500">{u.dependencia}</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {u.isActive ? (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Habilitado
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                Deshabilitado
                              </span>
                            )}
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
      </div>

      {/* Modal Nueva Sede */}
      <Modal
        isOpen={modalSedeOpen}
        onClose={() => setModalSedeOpen(false)}
        title="Crear Nueva Sede Territorial"
        description="Incorpore una nueva casa de cultura o centro formativo a la red patrimonial."
      >
        <form onSubmit={handleCrearSede} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Código Único de la Sede *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: SEDE-NORTE, CC-COMUNA-3"
              value={formSede.codigo}
              onChange={(e) => setFormSede({ ...formSede, codigo: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono uppercase bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nombre Oficial de la Sede *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Casa de la Cultura San Fernando"
              value={formSede.nombre}
              onChange={(e) => setFormSede({ ...formSede, nombre: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Dirección Física
            </label>
            <input
              type="text"
              placeholder="Ej: Carrera 24 # 35-10"
              value={formSede.direccion}
              onChange={(e) => setFormSede({ ...formSede, direccion: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Teléfono</label>
              <input
                type="text"
                placeholder="Ej: 6067341200"
                value={formSede.telefono}
                onChange={(e) => setFormSede({ ...formSede, telefono: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Director / Responsable</label>
              <input
                type="text"
                placeholder="Nombre del director"
                value={formSede.responsableNombre}
                onChange={(e) => setFormSede({ ...formSede, responsableNombre: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalSedeOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={guardandoSede}
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white font-medium"
            >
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
            <label className="block font-semibold text-slate-700 mb-1">
              Nombre de la Categoría *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Instrumentos de Cuerda, Obras Pictóricas"
              value={formCat.nombre}
              onChange={(e) => setFormCat({ ...formCat, nombre: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Clasificación Normativa *
              </label>
              <select
                value={formCat.tipoBien}
                onChange={(e) => setFormCat({ ...formCat, tipoBien: e.target.value as TipoBien })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="DEVOLUTIVO">DEVOLUTIVO (Activo fijo)</option>
                <option value="CONSUMO">CONSUMO (Insumo fungible)</option>
                <option value="CULTURAL">CULTURAL (Patrimonio)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Vida Útil (Meses)
              </label>
              <input
                type="number"
                min={0}
                disabled={formCat.tipoBien !== 'DEVOLUTIVO'}
                value={formCat.tipoBien === 'DEVOLUTIVO' ? formCat.vidaUtilMeses : 0}
                onChange={(e) => setFormCat({ ...formCat, vidaUtilMeses: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white disabled:bg-slate-100 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Código Contable
              </label>
              <input
                type="text"
                placeholder="Ej: 167001"
                value={formCat.codigoContable}
                onChange={(e) => setFormCat({ ...formCat, codigoContable: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Descripción
              </label>
              <input
                type="text"
                placeholder="Descripción breve"
                value={formCat.descripcion}
                onChange={(e) => setFormCat({ ...formCat, descripcion: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalCatOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={guardandoCat}
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white font-medium"
            >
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nombres y Apellidos Completos *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: María José Gómez"
                value={formUser.nombreCompleto}
                onChange={(e) => setFormUser({ ...formUser, nombreCompleto: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Cédula / N° Documento *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: 1098765432"
                value={formUser.numeroDocumento}
                onChange={(e) => setFormUser({ ...formUser, numeroDocumento: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Correo Electrónico Oficial *
              </label>
              <input
                type="email"
                required
                placeholder="usuario@cultura.gov.co"
                value={formUser.email}
                onChange={(e) => setFormUser({ ...formUser, email: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Contraseña Temporal *
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Mínimo 6 caracteres"
                value={formUser.password}
                onChange={(e) => setFormUser({ ...formUser, password: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Rol en el Sistema (RBAC) *
              </label>
              <select
                value={formUser.rol}
                onChange={(e) => setFormUser({ ...formUser, rol: e.target.value as Rol })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="CUENTADANTE">CUENTADANTE (Custodio de Activos)</option>
                <option value="ALMACENISTA">ALMACENISTA (Operador General)</option>
                <option value="AUDITOR">AUDITOR (Control Interno)</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN (Acceso Total)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Teléfono de Contacto
              </label>
              <input
                type="text"
                placeholder="Ej: 3105551234"
                value={formUser.telefono}
                onChange={(e) => setFormUser({ ...formUser, telefono: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Cargo Oficial</label>
              <input
                type="text"
                placeholder="Ej: Docente de Música, Curador"
                value={formUser.cargo}
                onChange={(e) => setFormUser({ ...formUser, cargo: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Dependencia o Área</label>
              <input
                type="text"
                placeholder="Ej: Escuela de Artes, Patrimonio"
                value={formUser.dependencia}
                onChange={(e) => setFormUser({ ...formUser, dependencia: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalUserOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={guardandoUser}
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white font-medium"
            >
              {guardandoUser ? 'Registrando...' : 'Registrar Usuario'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
