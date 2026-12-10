# REIMS Desarrollos · Portal de gestión

Portal interno de REIMS Desarrollos para gestionar proyectos inmobiliarios y de obra: compras, proveedores y pagos, gestión de obra, clientes y unidades, inversores, tesorería, contabilidad, cashflow y tableros, con usuarios, roles y permisos por proyecto.

**Tecnología:** Next.js 16 (App Router) + Supabase (Postgres, autenticación y seguridad por filas) · Hospedaje en Vercel.

## Puesta en marcha (una sola vez)

1. **Supabase.** Creá un proyecto en [supabase.com](https://supabase.com) (región São Paulo). En *SQL Editor*, ejecutá en orden el contenido de:
   - `supabase/migrations/0001_esquema.sql`
   - `supabase/migrations/0002_seguridad.sql`
   - `supabase/migrations/0003_automatismos.sql`

   (O, más simple: pegá entero `supabase/instalacion.sql`, que trae los tres juntos.)

   En *Authentication → Sign In / Providers* podés desactivar «Confirm email» si no querés que los usuarios confirmen por correo.
2. **Vercel.** Importá este repositorio en [vercel.com/new](https://vercel.com/new). En *Environment Variables* cargá:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Los dos están en Supabase → *Project Settings → API*. Desplegá.
3. **Primer ingreso.** Entrá a la URL de Vercel y creá tu cuenta. **El primer usuario queda como administrador.** Después, cada persona crea su cuenta y vos le asignás roles y proyectos en *Configuración → Usuarios*.

## Desarrollo local

```bash
npm install
npx supabase start          # base local con Docker (aplica las migraciones)
cp .env.example .env.local  # completar con los datos de `npx supabase status`
npm run dev
```

## Cómo está organizado

- `src/lib/modulos.ts`: registro de módulos. Cada pantalla de alta, edición, listado, búsqueda y exportación CSV se arma desde acá; agregar un campo es agregar una línea.
- `src/lib/navegacion.ts`: menú lateral y permiso requerido por cada enlace.
- `src/app/p/[pid]/…`: pantallas del proyecto (dashboard, cashflow, cuentas corrientes, Gantt, calendario, contabilidad…).
- `src/app/(general)/…`: vista general (inicio, maestros, configuración, usuarios y roles, aprobaciones).
- `supabase/migrations`: tablas, vistas, permisos (RLS) y automatismos (pagos, cobranzas y aportes impactan solos en tesorería).

## Permisos

Cada rol define, por módulo, si puede **ver, crear, editar o eliminar**. Además, cada usuario solo ve los proyectos en los que es miembro (los administradores ven todo). La base de datos aplica estas reglas aunque alguien intente saltearse la interfaz. En *Aprobaciones*, el permiso «editar» habilita aprobar o rechazar órdenes de compra, órdenes de pago, pedidos y certificados.

## Pendiente para próximas etapas

- Facturación electrónica con ARCA (AFIP) para obtener CAE automáticamente.
- Envío real de emails del Centro de envíos (requiere un proveedor como Resend).
- Asistente de IA para cargar planillas y consultar datos.
- Asientos contables automáticos a partir de facturas, pagos y cobranzas.
- Carga de archivos adjuntos (facturas en PDF) con Supabase Storage.
