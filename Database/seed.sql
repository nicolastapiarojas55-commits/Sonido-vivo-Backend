SET client_encoding TO 'UTF8';
INSERT INTO usuario (run, nombre, apellidos, email, password, tipo)
VALUES (
    '111111111',
    'Admin',
    'Sistema',
    'admin@duoc.cl',
    '$2a$12$Tlqw7QX6mNq3DJpMRPvhrOUzmS2GxW3aKr0a6zS9alCwJMh5AECyy', --"12345" NO BORRAR
    'Administrador'
) ON CONFLICT (email) DO NOTHING;

INSERT INTO admin (usuario_id)
SELECT id FROM usuario WHERE email = 'admin@duoc.cl'
ON CONFLICT (usuario_id) DO NOTHING;


INSERT INTO region (nombre) VALUES
  ('Arica y Parinacota'),
  ('Tarapacá'),
  ('Antofagasta'),
  ('Atacama'),
  ('Coquimbo'),
  ('Valparaíso'),
  ('Región Metropolitana'),
  ('O''Higgins'),
  ('Maule'),
  ('Ñuble'),
  ('Biobío'),
  ('La Araucanía'),
  ('Los Ríos'),
  ('Los Lagos'),
  ('Aysén'),
  ('Magallanes')
ON CONFLICT (nombre) DO NOTHING;

DELETE FROM region WHERE nombre LIKE '%├%';

INSERT INTO comuna (region_id, nombre)
SELECT r.id, v.comuna
FROM (VALUES
  ('Arica y Parinacota', 'Arica'),
  ('Arica y Parinacota', 'Camarones'),
  ('Arica y Parinacota', 'Putre'),
  ('Arica y Parinacota', 'General Lagos'),
  ('Tarapacá', 'Iquique'),
  ('Tarapacá', 'Alto Hospicio'),
  ('Tarapacá', 'Pozo Almonte'),
  ('Tarapacá', 'Pica'),
  ('Tarapacá', 'Huara'),
  ('Antofagasta', 'Antofagasta'),
  ('Antofagasta', 'Calama'),
  ('Antofagasta', 'Tocopilla'),
  ('Antofagasta', 'Mejillones'),
  ('Antofagasta', 'San Pedro de Atacama'),
  ('Atacama', 'Copiapó'),
  ('Atacama', 'Vallenar'),
  ('Atacama', 'Caldera'),
  ('Atacama', 'Huasco'),
  ('Atacama', 'Chañaral'),
  ('Coquimbo', 'La Serena'),
  ('Coquimbo', 'Coquimbo'),
  ('Coquimbo', 'Ovalle'),
  ('Coquimbo', 'Illapel'),
  ('Coquimbo', 'Vicuña'),
  ('Valparaíso', 'Valparaíso'),
  ('Valparaíso', 'Viña del Mar'),
  ('Valparaíso', 'Quilpué'),
  ('Valparaíso', 'Villa Alemana'),
  ('Valparaíso', 'San Antonio'),
  ('Valparaíso', 'Los Andes'),
  ('Región Metropolitana', 'Santiago'),
  ('Región Metropolitana', 'La Pintana'),
  ('Región Metropolitana', 'El Bosque'),
  ('Región Metropolitana', 'San Bernardo'),
  ('Región Metropolitana', 'Maipú'),
  ('Región Metropolitana', 'Providencia'),
  ('Región Metropolitana', 'Las Condes'),
  ('Región Metropolitana', 'Florida'),
  ('Región Metropolitana', 'Talagante'),
  ('Región Metropolitana', 'Calera de Tango'),
  ('O''Higgins', 'Rancagua'),
  ('O''Higgins', 'Machalí'),
  ('O''Higgins', 'San Fernando'),
  ('O''Higgins', 'Rengo'),
  ('O''Higgins', 'Pichilemu'),
  ('Maule', 'Talca'),
  ('Maule', 'Curicó'),
  ('Maule', 'Linares'),
  ('Maule', 'Constitución'),
  ('Maule', 'Cauquenes'),
  ('Ñuble', 'Chillán'),
  ('Ñuble', 'San Carlos'),
  ('Ñuble', 'Bulnes'),
  ('Ñuble', 'Quillón'),
  ('Ñuble', 'Coihueco'),
  ('Biobío', 'Concepción'),
  ('Biobío', 'Talcahuano'),
  ('Biobío', 'Los Ángeles'),
  ('Biobío', 'San Pedro de La Paz'),
  ('Biobío', 'Coronel'),
  ('Biobío', 'Lota'),
  ('La Araucanía', 'Temuco'),
  ('La Araucanía', 'Padre Las Casas'),
  ('La Araucanía', 'Villarrica'),
  ('La Araucanía', 'Pucón'),
  ('La Araucanía', 'Angol'),
  ('Los Ríos', 'Valdivia'),
  ('Los Ríos', 'La Unión'),
  ('Los Ríos', 'Río Bueno'),
  ('Los Ríos', 'Panguipulli'),
  ('Los Ríos', 'Futrono'),
  ('Los Lagos', 'Puerto Montt'),
  ('Los Lagos', 'Osorno'),
  ('Los Lagos', 'Castro'),
  ('Los Lagos', 'Ancud'),
  ('Los Lagos', 'Puerto Varas'),
  ('Aysén', 'Coyhaique'),
  ('Aysén', 'Puerto Aysén'),
  ('Aysén', 'Cochrane'),
  ('Aysén', 'Chile Chico'),
  ('Magallanes', 'Punta Arenas'),
  ('Magallanes', 'Puerto Natales'),
  ('Magallanes', 'Porvenir'),
  ('Magallanes', 'Cabo de Hornos')
) AS v(region, comuna)
JOIN region r ON r.nombre = v.region
WHERE NOT EXISTS (SELECT 1 FROM comuna c WHERE c.region_id = r.id AND c.nombre = v.comuna);


INSERT INTO marca (nombre) VALUES
  ('Yamaha'),
  ('Fender'),
  ('Takamine'),
  ('Squier'),
  ('Epiphone'),
  ('Pearl'),
  ('Roland'),
  ('Zildjian'),
  ('Arturia'),
  ('M-Audio'),
  ('Marshall'),
  ('Hartke'),
  ('Fishman'),
  ('Shure'),
  ('Audio-Tech.'),
  ('Blue'),
  ('Boss'),
  ('MXR'),
  ('Ibanez'),
  ('Ernie Ball'),
  ('Dunlop'),
  ('Snark'),
  ('Monster'),
  ('Hercules'),
  ('Focusrite'),
  ('Sennheiser')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO modelo (marca_id, nombre)
SELECT m.id, v.modelo
FROM (VALUES
  ('Yamaha', 'F310'),
  ('Fender', 'CD-60S'),
  ('Yamaha', 'C40'),
  ('Takamine', 'GN20CE'),
  ('Yamaha', 'JR1'),
  ('Squier', 'Affinity Strat'),
  ('Epiphone', 'Les Paul Std'),
  ('Epiphone', 'SG Standard'),
  ('Squier', 'Affinity Tele'),
  ('Epiphone', 'ES-335'),
  ('Squier', 'Affinity PJ'),
  ('Fender', 'Player Jazz'),
  ('Yamaha', 'APX700II'),
  ('Pearl', 'Roadshow'),
  ('Roland', 'TD-02KV'),
  ('Pearl', 'STE1450'),
  ('Zildjian', 'A Series'),
  ('Yamaha', 'PSR-E373'),
  ('Yamaha', 'P-45'),
  ('Arturia', 'MiniLab MKII'),
  ('M-Audio', 'Hammer 88'),
  ('Fender', 'Frontman 15G'),
  ('Marshall', 'MG40GFX'),
  ('Hartke', 'HD100'),
  ('Fishman', 'Loudbox Mini'),
  ('Shure', 'SM58'),
  ('Shure', 'SM57'),
  ('Audio-Tech.', 'AT2020'),
  ('Blue', 'Yeti'),
  ('Boss', 'DS-1'),
  ('Boss', 'RV-6'),
  ('Boss', 'ME-80'),
  ('Boss', 'TU-3'),
  ('MXR', 'Carbon Copy'),
  ('Ibanez', 'TS9'),
  ('Ernie Ball', 'Super Slinky'),
  ('Ernie Ball', 'Earthwood'),
  ('Ernie Ball', 'Regular Slinky'),
  ('Fender', '351'),
  ('Dunlop', 'Trigger'),
  ('Snark', 'SN-5'),
  ('Monster', 'S100-I-3'),
  ('Monster', 'S100-I-6'),
  ('Hercules', 'GS302B'),
  ('Hercules', 'WAH-202'),
  ('Focusrite', 'Scarlett Solo'),
  ('Audio-Tech.', 'ATH-M20x'),
  ('Audio-Tech.', 'ATH-M50x'),
  ('Yamaha', 'HS5'),
  ('Sennheiser', 'MZP 40')
) AS v(marca, modelo)
JOIN marca m ON m.nombre = v.marca
ON CONFLICT (marca_id, nombre) DO NOTHING;

INSERT INTO producto (codigo, categoria, nombre, descripcion, precio, stock, marca_id, modelo_id)
SELECT v.codigo, v.categoria, v.nombre, v.descripcion, v.precio, v.stock, m.id, mo.id
FROM (VALUES
  ('GA001', 'Guitarras Acústicas', 'Guitarra Acústica Folk', 'Tapa de abeto, aros y fondo de meranti. Ideal para iniciantes.', 129990, 8, 'Yamaha', 'F310'),
  ('GA002', 'Guitarras Acústicas', 'Guitarra Acústica Dreadnought', 'Tapa de abeto macizo, brazo de caoba. Sonido cálido y proyectado.', 189990, 5, 'Fender', 'CD-60S'),
  ('GA003', 'Guitarras Acústicas', 'Guitarra Acústica Clásica 4/4', 'Nailon, tapa de abeto. Ideal para estudio y flamenco.', 89990, 10, 'Yamaha', 'C40'),
  ('GA004', 'Guitarras Acústicas', 'Guitarra Electroacústica', 'Pickup integrado, afinador incorporado.', 349990, 3, 'Takamine', 'GN20CE'),
  ('GA005', 'Guitarras Acústicas', 'Guitarra 3/4 Niños', 'Tamaño reducido para niños de 6 a 10 años.', 79990, 6, 'Yamaha', 'JR1'),
  ('GE001', 'Guitarras Eléctricas', 'Guitarra Eléctrica Stratocaster', 'Cuerpo de álamo, mástil de arce, pastillas SSS.', 249990, 5, 'Squier', 'Affinity Strat'),
  ('GE002', 'Guitarras Eléctricas', 'Guitarra Eléctrica Les Paul', 'Cuerpo caoba, tapa arce, pastillas humbucker.', 329990, 4, 'Epiphone', 'Les Paul Std'),
  ('GE003', 'Guitarras Eléctricas', 'Guitarra Eléctrica SG', 'Cuerpo caoba, mástil caoba, 2 humbuckers.', 319990, 3, 'Epiphone', 'SG Standard'),
  ('GE004', 'Guitarras Eléctricas', 'Guitarra Eléctrica Telecaster', 'Cuerpo álamo, clavijero vintage, 2 pastillas single.', 239990, 4, 'Squier', 'Affinity Tele'),
  ('GE005', 'Guitarras Eléctricas', 'Guitarra Eléctrica Semi-hollow', 'Semi-hueca, 2 humbuckers, ideal para jazz y blues.', 549990, 2, 'Epiphone', 'ES-335'),
  ('BA001', 'Bajos Eléctricos', 'Bajo Eléctrico 4 Cuerdas', 'Pickup PJ, cuerpo álamo, mástil arce.', 299990, 5, 'Squier', 'Affinity PJ'),
  ('BA002', 'Bajos Eléctricos', 'Bajo Eléctrico Jazz Bass', 'Alder body, 2 Alnico V Jazz single-coil.', 699990, 2, 'Fender', 'Player Jazz'),
  ('BA003', 'Bajos Eléctricos', 'Bajo Acústico 4 Cuerdas', 'Electroacústico, afinador incorporado.', 429990, 2, 'Yamaha', 'APX700II'),
  ('BT001', 'Baterías', 'Batería Acústica 5 piezas', 'Incluye stands, platillos y pedal de bombo.', 599990, 2, 'Pearl', 'Roadshow'),
  ('BT002', 'Baterías', 'Batería Electrónica 8 pads', 'Módulo TD-02, 8 pads de goma, pedal hi-hat.', 799990, 2, 'Roland', 'TD-02KV'),
  ('BT003', 'Baterías', 'Caja Snare 14"', 'Acero, 14x5", 10 tensores.', 89990, 4, 'Pearl', 'STE1450'),
  ('BT004', 'Baterías', 'Platillo Hi-Hat 14"', 'Latón B20, sonido brillante y claro.', 149990, 3, 'Zildjian', 'A Series'),
  ('BT005', 'Baterías', 'Platillo Crash 16"', 'Latón B20, ataque rápido.', 129990, 3, 'Zildjian', 'A Series'),
  ('TC001', 'Teclados y Pianos', 'Teclado Digital 61 teclas', '61 teclas sensibles al tacto, 622 voces.', 249990, 4, 'Yamaha', 'PSR-E373'),
  ('TC002', 'Teclados y Pianos', 'Piano Digital 88 teclas', '88 teclas pesadas, 10 voces, pedal sustain incluido.', 499990, 2, 'Yamaha', 'P-45'),
  ('TC003', 'Teclados y Pianos', 'Sintetizador 49 teclas', 'MIDI controller, 49 mini teclas.', 129990, 5, 'Arturia', 'MiniLab MKII'),
  ('TC004', 'Teclados y Pianos', 'Teclado MIDI 88 teclas', '88 teclas martillo, sin sonidos propios.', 399990, 2, 'M-Audio', 'Hammer 88'),
  ('AM001', 'Amplificadores', 'Amplificador Guitarra 15W', '15W, distorsión incorporada, entrada auxiliar.', 99990, 5, 'Fender', 'Frontman 15G'),
  ('AM002', 'Amplificadores', 'Amplificador Guitarra 40W', '40W, 4 canales, efectos digitales integrados.', 299990, 3, 'Marshall', 'MG40GFX'),
  ('AM003', 'Amplificadores', 'Amplificador Bajo 100W', '100W, tweeter integrado, ecualizador de 4 bandas.', 449990, 2, 'Hartke', 'HD100'),
  ('AM004', 'Amplificadores', 'Amplificador Acústico 40W', '60W, 2 canales, reverb y chorus incorporados.', 499990, 2, 'Fishman', 'Loudbox Mini'),
  ('MI001', 'Micrófonos', 'Micrófono Dinámico Cardioide', 'Estándar industria para voz en vivo.', 149990, 8, 'Shure', 'SM58'),
  ('MI002', 'Micrófonos', 'Micrófono Dinámico Instrumento', 'Ideal para captura de instrumentos y amplificadores.', 139990, 6, 'Shure', 'SM57'),
  ('MI003', 'Micrófonos', 'Micrófono Condensador', 'Cardioide, XLR, ideal para grabación en estudio.', 199990, 4, 'Audio-Tech.', 'AT2020'),
  ('MI004', 'Micrófonos', 'Micrófono USB de Condensador', 'USB, 4 patrones polares, ideal para streaming y podcast.', 299990, 5, 'Blue', 'Yeti'),
  ('PE001', 'Pedales de Efectos', 'Pedal Distorsión', 'Clásico pedal de distorsión, 3 controles.', 79990, 7, 'Boss', 'DS-1'),
  ('PE002', 'Pedales de Efectos', 'Pedal Reverb', '8 modos de reverb, control de shimmer.', 179990, 4, 'Boss', 'RV-6'),
  ('PE003', 'Pedales de Efectos', 'Pedal Multi-efectos', 'Diseño tipo pedalboard, 8 efectos simultáneos.', 349990, 2, 'Boss', 'ME-80'),
  ('PE004', 'Pedales de Efectos', 'Pedal Tuner Cromático', 'Afinador cromático, indicador de tono.', 89990, 8, 'Boss', 'TU-3'),
  ('PE005', 'Pedales de Efectos', 'Pedal Delay', 'Delay analógico cálido, tiempo 600ms.', 179990, 4, 'MXR', 'Carbon Copy'),
  ('PE006', 'Pedales de Efectos', 'Pedal Overdrive', 'Tube Screamer clásico, sonido suave y orgánico.', 99990, 6, 'Ibanez', 'TS9'),
  ('AC001', 'Accesorios', 'Cuerdas Guitarra Eléctrica 09-42', 'Juego 6 cuerdas, calibre ligero.', 8990, 25, 'Ernie Ball', 'Super Slinky'),
  ('AC002', 'Accesorios', 'Cuerdas Guitarra Acústica 12-53', 'Bronce fósforo, sonido cálido.', 10990, 20, 'Ernie Ball', 'Earthwood'),
  ('AC003', 'Accesorios', 'Cuerdas Bajo 45-105', 'Cuerdas de níquel enrollado, set 4 cuerdas.', 14990, 12, 'Ernie Ball', 'Regular Slinky'),
  ('AC004', 'Accesorios', 'Púas de Guitarra x10 (0.73mm)', 'Celulosa, grosor medio.', 3990, 50, 'Fender', '351'),
  ('AC005', 'Accesorios', 'Capotraste Guitarra', 'Capotraste de resorte, compatible 6 cuerdas.', 12990, 15, 'Dunlop', 'Trigger'),
  ('AC006', 'Accesorios', 'Afinador de Clip', 'Afinador cromático de clip, pantalla giratoria.', 8990, 20, 'Snark', 'SN-5'),
  ('AC007', 'Accesorios', 'Cable Instrumento 3m', 'Cable trenzado, conectores dorados, 3 metros.', 12990, 15, 'Monster', 'S100-I-3'),
  ('AC008', 'Accesorios', 'Cable Instrumento 6m', 'Cable trenzado, conectores dorados, 6 metros.', 17990, 10, 'Monster', 'S100-I-6'),
  ('AC009', 'Accesorios', 'Soporte Guitarra de Piso', 'Soporte plegable con enganche automático.', 22990, 12, 'Hercules', 'GS302B'),
  ('AC010', 'Accesorios', 'Soporte Guitarra de Pared', 'Montaje a pared, enganche automático.', 18990, 10, 'Hercules', 'WAH-202'),
  ('ES001', 'Estudio y Grabación', 'Interfaz de Audio 2x2 USB', '1 entrada XLR+instrumento, 2 salidas, 24bit/192kHz.', 149990, 4, 'Focusrite', 'Scarlett Solo'),
  ('ES002', 'Estudio y Grabación', 'Auriculares de Estudio', 'Circumaurales, respuesta 15Hz-20kHz.', 79990, 6, 'Audio-Tech.', 'ATH-M20x'),
  ('ES003', 'Estudio y Grabación', 'Auriculares de Estudio Pro', 'Referencia de industria, sonido neutro y detallado.', 219990, 4, 'Audio-Tech.', 'ATH-M50x'),
  ('ES004', 'Estudio y Grabación', 'Monitor de Estudio 5"', 'Altavoz activo, respuesta plana, ideal mezcla.', 349990, 2, 'Yamaha', 'HS5'),
  ('ES005', 'Estudio y Grabación', 'Pop Filter para Micrófono', 'Doble malla, brazo flexible con clip.', 14990, 8, 'Sennheiser', 'MZP 40')
) AS v(codigo, categoria, nombre, descripcion, precio, stock, marca, modelo)
JOIN marca m ON m.nombre = v.marca
JOIN modelo mo ON mo.marca_id = m.id AND mo.nombre = v.modelo
ON CONFLICT (codigo) DO UPDATE SET
  categoria = EXCLUDED.categoria,
  nombre = EXCLUDED.nombre,
  descripcion = EXCLUDED.descripcion,
  marca_id = EXCLUDED.marca_id,
  modelo_id = EXCLUDED.modelo_id;




--resolviendo temitas locales de windows opsops
UPDATE comuna c
SET region_id = limpia.id
FROM region rota
JOIN region limpia ON limpia.nombre = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
  rota.nombre, 'Ã¡', 'á'), 'Ã©', 'é'), 'Ã­', 'í'), 'Ã³', 'ó'), 'Ãº', 'ú'), 'Ã±', 'ñ'), 'Ã‘', 'Ñ')
WHERE c.region_id = rota.id
  AND rota.nombre LIKE '%Ã%';

DELETE FROM region WHERE nombre LIKE '%Ã%';

UPDATE comuna
SET nombre = REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(
  nombre, 'Ã¡', 'á'), 'Ã©', 'é'), 'Ã­', 'í'), 'Ã³', 'ó'), 'Ãº', 'ú'), 'Ã±', 'ñ'), 'Ã‘', 'Ñ')
WHERE nombre LIKE '%Ã%';

DELETE FROM comuna c1
USING comuna c2
WHERE c1.id > c2.id
  AND c1.region_id = c2.region_id
  AND c1.nombre = c2.nombre;

INSERT INTO punto_retiro (nombre, direccion, latitud, longitud, horario, telefono, es_tienda)
SELECT * FROM (VALUES
  ('Sonido Vivo - Tienda', 'Av. Valparaíso 1234, Viña del Mar (dirección referencial)', -33.0245, -71.5518, 'Lun a Sáb 10:00 a 19:00', '+56912345678', TRUE),
  ('Punto de retiro Reñaca', 'Av. Borgoño 14500, Reñaca, Viña del Mar (dirección referencial)', -32.9610, -71.5490, 'Lun a Vie 10:00 a 18:00', NULL, FALSE),
  ('Punto de retiro Valparaíso', 'Plaza Sotomayor, Valparaíso (dirección referencial)', -33.0393, -71.6273, 'Lun a Vie 11:00 a 18:00', NULL, FALSE)
) AS v(nombre, direccion, latitud, longitud, horario, telefono, es_tienda)
WHERE NOT EXISTS (SELECT 1 FROM punto_retiro);