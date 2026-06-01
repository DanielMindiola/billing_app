import * as SQLite from 'expo-sqlite';

// Mantenemos la persistencia en el archivo limpio que configuramos previamente
const db = SQLite.openDatabaseSync('facturacion_v2.db');

export const initDatabase = () => {
  try {
    // 1. Activar soporte para llaves foráneas en SQLite
    db.execSync('PRAGMA foreign_keys = ON;');

    // 1. Crear e inicializar la Tabla de Usuarios para el Login
db.runSync(`
  CREATE TABLE IF NOT EXISTS t_usuarios (
    usua_id INTEGER PRIMARY KEY AUTOINCREMENT,
    usua_login TEXT UNIQUE NOT NULL,
    usua_password TEXT NOT NULL,
    usua_nombre TEXT NOT NULL
  );
`);

// 2. Insertar usuario de prueba si la tabla está vacía
const usuariosCount = db.getAllSync('SELECT COUNT(*) as total FROM t_usuarios');
if (usuariosCount[0].total === 0) {
  db.runSync(
    `INSERT INTO t_usuarios (usua_login, usua_password, usua_nombre) VALUES (?, ?, ?);`,
    ['juan.perez', 'clave1234', 'Juan Pérez']
  );
  console.log('¡Usuario de prueba (juan.perez) creado con éxito!');
}

    // 2. Creación del esquema relacional (Todas tus tablas originales intactas)
    db.execSync(`
      CREATE TABLE IF NOT EXISTS t_provincia (
        prov_id INTEGER PRIMARY KEY AUTOINCREMENT,
        prov_nombres TEXT NOT NULL,
        prov_codigo TEXT
      );

      CREATE TABLE IF NOT EXISTS t_ciudad (
        ciud_id INTEGER PRIMARY KEY AUTOINCREMENT,
        ciud_nombre TEXT NOT NULL,
        ciu_codigo TEXT,
        prov_id INTEGER,
        FOREIGN KEY (prov_id) REFERENCES t_provincia(prov_id)
      );

      CREATE TABLE IF NOT EXISTS t_vendedor (
        vend_id INTEGER PRIMARY KEY AUTOINCREMENT,
        vend_cedula TEXT UNIQUE NOT NULL,
        vend_nombre TEXT NOT NULL,
        vend_correo TEXT
      );

      CREATE TABLE IF NOT EXISTS t_cliente (
        cli_id INTEGER PRIMARY KEY AUTOINCREMENT,
        cli_cedula TEXT UNIQUE NOT NULL,
        cli_nombres TEXT NOT NULL,
        cli_correo TEXT,
        cli_direccion TEXT,
        ciud_id INTEGER,
        prov_id INTEGER,
        FOREIGN KEY (ciud_id) REFERENCES t_ciudad(ciud_id),
        FOREIGN KEY (prov_id) REFERENCES t_provincia(prov_id)
      );

      CREATE TABLE IF NOT EXISTS t_proveedor (
        provee_id INTEGER PRIMARY KEY AUTOINCREMENT,
        provee_codigo TEXT UNIQUE NOT NULL,
        provee_nombre TEXT NOT NULL,
        provee_telefono TEXT,
        provee_direccion TEXT,
        ciud_id INTEGER,
        FOREIGN KEY (ciud_id) REFERENCES t_ciudad(ciud_id)
      );

      CREATE TABLE IF NOT EXISTS t_iva (
        iva_id INTEGER PRIMARY KEY AUTOINCREMENT,
        iva_descripcion TEXT,
        iva_valor REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS t_productos (
        produc_id INTEGER PRIMARY KEY AUTOINCREMENT,
        produc_serie TEXT UNIQUE,
        produc_nombre TEXT NOT NULL,
        produc_cantidad REAL NOT NULL,
        produc_precio REAL NOT NULL,
        provee_id INTEGER,
        FOREIGN KEY (provee_id) REFERENCES t_proveedor(provee_id)
      );

      CREATE TABLE IF NOT EXISTS t_factura (
        fac_id INTEGER PRIMARY KEY AUTOINCREMENT,
        fac_numero TEXT UNIQUE NOT NULL,
        fac_fecha TEXT NOT NULL,
        cli_id INTEGER,
        vend_id INTEGER,
        fac_subtotal REAL NOT NULL,
        iva_id INTEGER,
        fac_descuento REAL DEFAULT 0,
        fac_total REAL NOT NULL,
        FOREIGN KEY (cli_id) REFERENCES t_cliente(cli_id),
        FOREIGN KEY (vend_id) REFERENCES t_vendedor(vend_id),
        FOREIGN KEY (iva_id) REFERENCES t_iva(iva_id)
      );

      CREATE TABLE IF NOT EXISTS t_detalle_factura (
        det_fac_id INTEGER PRIMARY KEY AUTOINCREMENT,
        fac_id INTEGER,
        produc_id INTEGER,
        det_fac_cant REAL NOT NULL,
        det_fac_precio_unitario REAL NOT NULL,
        det_fac_total REAL NOT NULL,
        FOREIGN KEY (fac_id) REFERENCES t_factura(fac_id),
        FOREIGN KEY (produc_id) REFERENCES t_productos(produc_id)
      );
    `);

    // 3. Inyección controlada de Datos Semilla (Solo si las tablas están vacías)
    
    // Vendedor Base
    const vendedores = db.getAllSync('SELECT COUNT(*) as total FROM t_vendedor');
    if (vendedores[0].total === 0) {
      db.runSync(`INSERT INTO t_vendedor (vend_cedula, vend_nombre, vend_correo) VALUES ('1315556662', 'Juan Pérez', 'juan.perez@sistema.com');`);
    }

    // Configuración del IVA (15% vigente)
    const ivas = db.getAllSync('SELECT COUNT(*) as total FROM t_iva');
    if (ivas[0].total === 0) {
      db.runSync(`INSERT INTO t_iva (iva_descripcion, iva_valor) VALUES ('IVA 15%', 0.15);`);
    }

    // MAPA COMPLETO DE PROVINCIAS Y CANTONES DEL ECUADOR
    const provinciasCount = db.getAllSync('SELECT COUNT(*) as total FROM t_provincia');
    if (provinciasCount[0].total === 0) {
      
      // Estructura ordenada de las 24 provincias y sus cantones principales
      const mapaEcuador = [
        { nom: 'Azuay', cod: 'AZ', ciudades: ['Cuenca', 'Gualaceo', 'Paute', 'Santa Isabel', 'Chordeleg'] },
        { nom: 'Bolívar', cod: 'BO', ciudades: ['Guaranda', 'San Miguel', 'Chimbo', 'Caluma'] },
        { nom: 'Cañar', cod: 'CA', ciudades: ['Azogues', 'La Troncal', 'Cañar', 'Biblián'] },
        { nom: 'Carchi', cod: 'CC', ciudades: ['Tulcán', 'San Gabriel', 'El Ángel', 'Mira'] },
        { nom: 'Chimborazo', cod: 'CH', ciudades: ['Riobamba', 'Alausí', 'Guano', 'Chambo', 'Colta'] },
        { nom: 'Cotopaxi', cod: 'CO', ciudades: ['Latacunga', 'Pujilí', 'Salcedo', 'La Maná', 'Saquisilí'] },
        { nom: 'El Oro', cod: 'EO', ciudades: ['Machala', 'Pasaje', 'Santa Rosa', 'Huaquillas', 'Arenillas', 'Piñas'] },
        { nom: 'Esmeraldas', cod: 'ES', ciudades: ['Esmeraldas', 'Quinindé', 'Atacames', 'San Lorenzo', 'Muisne'] },
        { nom: 'Galápagos', cod: 'GA', ciudades: ['Puerto Ayora', 'Puerto Baquerizo Moreno', 'Puerto Villamil'] },
        { nom: 'Guayas', cod: 'GU', ciudades: ['Guayaquil', 'Durán', 'Milagro', 'Samborondón', 'Daule', 'Salitre', 'Empalme'] },
        { nom: 'Imbabura', cod: 'IM', ciudades: ['Ibarra', 'Otavalo', 'Cotacachi', 'Atuntaqui', 'Pimampiro'] },
        { nom: 'Loja', cod: 'LO', ciudades: ['Loja', 'Catamayo', 'Cariamanga', 'Macará', 'Saraguro'] },
        { nom: 'Los Ríos', cod: 'LR', ciudades: ['Babahoyo', 'Quevedo', 'Buena Fe', 'Vinces', 'Ventanas'] },
        { nom: 'Manabí', cod: 'MA', ciudades: ['Chone', 'Portoviejo', 'Manta', 'Montecristi', 'El Carmen', 'Bahía de Caráquez', 'Calceta', 'Jipijapa', 'Pedernales'] },
        { nom: 'Morona Santiago', cod: 'MS', ciudades: ['Macas', 'Gualaquiza', 'Sucúa', 'Limón Indanza'] },
        { nom: 'Napo', cod: 'NA', ciudades: ['Tena', 'Archidona', 'Baeza', 'El Chaco'] },
        { nom: 'Orellana', cod: 'OR', ciudades: ['El Coca', 'La Joya de los Sachas', 'Loreto'] },
        { nom: 'Pastaza', cod: 'PA', ciudades: ['Puyo', 'Mera', 'Santa Clara'] },
        { nom: 'Pichincha', cod: 'PI', ciudades: ['Quito', 'Sangolquí', 'Machachi', 'Cayambe', 'Tabacundo'] },
        { nom: 'Santa Elena', cod: 'SE', ciudades: ['Santa Elena', 'La Libertad', 'Salinas'] },
        { nom: 'Santo Domingo', cod: 'SD', ciudades: ['Santo Domingo', 'La Concordia'] },
        { nom: 'Sucumbíos', cod: 'SU', ciudades: ['Nueva Loja', 'Shushufindi', 'Cáscales'] },
        { nom: 'Tungurahua', cod: 'TU', ciudades: ['Ambato', 'Baños', 'Pelileo', 'Píllaro', 'Quero'] },
        { nom: 'Zamora Chinchipe', cod: 'ZC', ciudades: ['Zamora', 'Yantzaza', 'El Pangui'] }
      ];

      // Inserción iterativa en lotes síncronos
      mapaEcuador.forEach((prov) => {
        const resProv = db.runSync(
          `INSERT INTO t_provincia (prov_nombres, prov_codigo) VALUES (?, ?);`,
          [prov.nom, prov.cod]
        );
        const provId = resProv.lastInsertRowId;

        prov.ciudades.forEach((ciudad, index) => {
          const ciuCodigo = `${prov.cod}-${100 + index}`;
          db.runSync(
            `INSERT INTO t_ciudad (ciud_nombre, ciu_codigo, prov_id) VALUES (?, ?, ?);`,
            [ciudad, ciuCodigo, provId]
          );
        });
      });
    }

    console.log("¡Base de datos y divisiones territoriales inicializadas con éxito!");
  } catch (error) {
    console.error("Error crítico inicializando base de datos:", error);
  }
};

export { db };