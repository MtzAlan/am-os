/* Datos de ejemplo del menú digital de muestra (un menú por giro).
   Platillo: n nombre, d descripción, p precio base, f foto en img/<f>.webp (solo si la foto es de ese platillo y no trae marcas a la vista),
   dest: destacado de la sección, ops: grupos de opciones.
   Grupo: t título, varios: se pueden marcar varias (extras); si no, se elige una y la primera es la de base.
   Opción: [etiqueta, costo extra]. */
(function(){
const carne={t:'Carne',o:[['Asada',0],['Pastor',0],['Adobada',0],['Chorizo',0]]};
const agua={t:'Tamaño',o:[['Medio litro',0],['Litro',18]]};
const sabores={t:'Sabor',o:[['Cola',0],['Cola sin azúcar',0],['Toronja',0],['Manzana',0],['Agua mineral',0]]};
const leche={t:'Leche',o:[['Entera',0],['Deslactosada',0],['Avena',12],['Almendra',12]]};
const vaso={t:'Tamaño',o:[['Chico, 8 oz',0],['Grande, 12 oz',10]]};
const vasoFrio={t:'Tamaño',o:[['Mediano, 12 oz',0],['Grande, 16 oz',12]]};
const shot={t:'Extras',varios:1,o:[['Shot extra de espresso',15],['Jarabe de vainilla',10]]};
const pizzaT={t:'Tamaño',o:[['Mediana, 8 rebanadas',0],['Grande, 10 rebanadas',50],['Familiar, 12 rebanadas',100]]};
const orilla={t:'Orilla',o:[['Tradicional',0],['Rellena de queso',45]]};
const pizzaX={t:'Extras',varios:1,o:[['Queso extra',30],['Pepperoni',30],['Champiñones',25],['Jalapeño',15]]};
const pz=[pizzaT,orilla,pizzaX];
const mitades=['Pepperoni','Margarita','Cuatro quesos','Hawaiana','Mexicana','Vegetariana'].map(s=>[s,0]);
const picor={t:'Picor',o:[['Medio',0],['Poco',0],['Bravo',0]]};

/* estrella: [foto del encabezado, ancho en px a 390, alto/ancho de la foto]. No debe ser la foto del primer destacado.
   hrs: [día inicial, día final, abre, cierra] con 0 = domingo. Horario de ejemplo, amplio y sin día de descanso. */
window.MENU_DATOS={
 tacos:{kick:'Taquería',estrella:['asada',214,.6],hrs:[[0,6,'13:00','01:00']],
  cats:[
   {t:'Tacos',nota:'Van con cebolla, cilantro y salsas; si los quieres sin algo, dilo en la nota.',items:[
    {n:'Taco al pastor',d:'Con piña, cebolla y cilantro',p:24,f:'pastor',dest:1},
    {n:'Taco de adobada',d:'Puerco en adobo de chile guajillo',p:24},
    {n:'Taco de asada',d:'Res asada, cebolla y cilantro',p:26,f:'asada'},
    {n:'Taco de chorizo',d:'Con cebolla y cilantro',p:24},
    {n:'Taco de tripa',d:'Doradita o suave',p:32,ops:[{t:'Término',o:[['Doradita',0],['Suave',0]]}]},
    {n:'Taco de lengua',d:'Con cebolla y cilantro',p:38}]},
   {t:'Especialidades',items:[
    {n:'Quesadilla con carne',d:'Tortilla de harina, queso y la carne que elijas',p:68,f:'quesadillas',ops:[carne]},
    {n:'Birria en su consomé',d:'De res, con cebolla, cilantro y tortillas',p:105,f:'birria',ops:[{t:'Tamaño',o:[['Plato chico',0],['Plato grande',30]]}]},
    {n:'Torta de asada',d:'Con aguacate, queso, cebolla y cilantro',p:89,f:'torta'},
    {n:'Volcán',d:'Tostada con queso gratinado y carne',p:40,ops:[carne]},
    {n:'Gringa',d:'Dos tortillas de harina, queso y pastor',p:78}]},
   {t:'Para acompañar',items:[
    {n:'Guacamole',d:'Orden con totopos',p:72,f:'guacamole'},
    {n:'Queso fundido',d:'Con tortillas de harina',p:85,ops:[{t:'Preparación',o:[['Natural',0],['Con chorizo',15],['Con champiñones',15]]}]},
    {n:'Frijoles charros',d:'Con tocino y chile',p:42}]},
   {t:'Bebidas',items:[
    {n:'Agua de horchata',d:'De arroz, con canela',p:28,f:'horchata',ops:[agua]},
    {n:'Refresco',d:'Elige el sabor',p:30,f:'refresco',ops:[sabores]},
    {n:'Agua de jamaica',d:'Medio litro o litro',p:28,ops:[agua]}]}]},

 fonda:{kick:'Cocina casera',estrella:['enchiladas',206,.658],hrs:[[1,6,'8:00','18:00'],[0,0,'9:00','16:00']],
  cats:[
   {t:'Desayunos',nota:'Se sirven hasta la 1 p.m. Incluyen frijoles y pan o tortillas.',items:[
    {n:'Chilaquiles',d:'Con crema, queso fresco y cebolla',p:98,f:'chilaquiles',dest:1,ops:[{t:'Salsa',o:[['Roja',0],['Verde',0],['Divorciados',0]]},{t:'Acompañados de',o:[['Solos',0],['Huevo estrellado',15],['Pollo deshebrado',25],['Cecina',45]]}]},
    {n:'Huevos rancheros',d:'Sobre tortilla, con salsa, frijoles y queso',p:92,f:'huevos'},
    {n:'Hot cakes',d:'Orden de cuatro, con frutos rojos y miel',p:85,f:'hotcakes'},
    {n:'Huevos al gusto',d:'Dos huevos, con la preparación que elijas',p:85,ops:[{t:'Preparación',o:[['Revueltos',0],['Estrellados',0],['A la mexicana',0],['Con jamón',8],['Con chorizo',10]]}]},
    {n:'Molletes',d:'Bolillo con frijoles, queso gratinado y pico de gallo',p:78,ops:[{t:'Preparación',o:[['Naturales',0],['Con chorizo',15],['Con jamón',12]]}]}]},
   {t:'Comida',nota:'De 1 a 6 p.m. Los guisados van con arroz, frijoles y tortillas.',items:[
    {n:'Milanesa',d:'Empanizada, con arroz y verduras',p:142,f:'milanesa',dest:1,ops:[{t:'De',o:[['Res',0],['Pollo',0]]}]},
    {n:'Carne en su jugo',d:'Con frijoles de la olla, tocino, cebolla y cilantro',p:125,f:'carneensujugo',ops:[{t:'Tamaño',o:[['Plato chico',0],['Plato grande',30]]}]},
    {n:'Enchiladas rojas',d:'Con queso, cebolla morada y huevo estrellado',p:118,f:'enchiladas'},
    {n:'Pollo en adobo',d:'Pierna y muslo en adobo de chiles secos, con arroz',p:135,f:'mole'},
    {n:'Comida corrida',d:'Sopa, guisado del día, arroz, frijoles, tortillas y agua',p:120,ops:[{t:'Para empezar',o:[['Sopa de fideo',0],['Consomé de pollo',0],['Arroz rojo',0]]}]},
    {n:'Bistec encebollado',d:'Con cebolla dorada, arroz y frijoles',p:145}]},
   {t:'Antojitos',items:[
    {n:'Quesadillas',d:'Orden de dos, de harina, con queso',p:85,f:'quesadillas',ops:[{t:'Relleno',o:[['Solo queso',0],['Flor de calabaza',10],['Rajas con crema',10],['Chicharrón prensado',15]]}]},
    {n:'Torta de carne asada',d:'Con aguacate, queso y cebolla',p:89,f:'torta'},
    {n:'Guacamole',d:'Orden con totopos',p:75,f:'guacamole'},
    {n:'Pozole rojo',d:'Con lechuga, rábano, cebolla y tostadas',p:98,ops:[{t:'Tamaño',o:[['Chico',0],['Grande',27]]},{t:'Carne',o:[['Puerco',0],['Pollo',0]]}]}]},
   {t:'Bebidas',items:[
    {n:'Agua de horchata',d:'De arroz, con canela',p:30,f:'horchata',ops:[agua]},
    {n:'Café de olla',d:'Con canela y piloncillo',p:35,f:'cafeolla'},
    {n:'Refresco',d:'Elige el sabor',p:30,f:'refresco',ops:[sabores]},
    {n:'Agua de jamaica',d:'Medio litro o litro',p:30,ops:[agua]}]}]},

 mariscos:{kick:'Marisquería',estrella:['aguachile',220,.519],hrs:[[0,6,'11:00','19:00']],
  cats:[
   {t:'Fríos',nota:'Llevan tostadas o galletas saladas. El picor se elige al agregar.',items:[
    {n:'Tostada de atún',d:'Atún en cubos, con mango y pepino',p:98,f:'tostada',dest:1},
    {n:'Ceviche de camarón',d:'Con jitomate, cebolla, chile y cilantro',p:150,f:'coctel',ops:[{t:'Tamaño',o:[['Chico',0],['Grande',60]]}]},
    {n:'Cóctel de camarón',d:'Con aguacate, cebolla y galletas saladas',p:145,ops:[{t:'Tamaño',o:[['Chico',0],['Mediano',40],['Grande',85]]}]},
    {n:'Aguachile de camarón',d:'Con pepino, cebolla morada y aguacate',p:215,f:'aguachile',ops:[{t:'Salsa',o:[['Verde',0],['Rojo',0],['Negro',0]]},picor]},
    {n:'Ostiones en su concha',d:'Con limón y salsa negra',p:165,ops:[{t:'Orden',o:[['Media docena',0],['Docena',125]]}]}]},
   {t:'Calientes',nota:'Van con arroz y ensalada.',items:[
    {n:'Camarones al mojo de ajo',d:'Con ajo dorado y perejil',p:245,f:'mojo',dest:1},
    {n:'Mojarra frita',d:'Entera, con limón, jitomate y cebolla',p:195,f:'pescado'},
    {n:'Camarones a la diabla',d:'En salsa de chiles secos',p:245,ops:[picor]},
    {n:'Filete de pescado',d:'Con la preparación que elijas',p:185,ops:[{t:'Preparación',o:[['Empanizado',0],['Al mojo de ajo',0],['A la diabla',0],['A la plancha',0]]}]},
    {n:'Tacos gobernador',d:'Orden de tres, con camarón y queso',p:138}]},
   {t:'Para acompañar',items:[
    {n:'Guacamole',d:'Orden con totopos',p:85,f:'guacamole'},
    {n:'Arroz blanco',d:'Orden',p:35},
    {n:'Papas a la francesa',d:'Orden',p:65}]},
   {t:'Bebidas',items:[
    {n:'Michelada',d:'Escarchada con chile y limón',p:85,f:'michelada',ops:[{t:'Cerveza',o:[['Clara',0],['Oscura',0]]},{t:'Extras',varios:1,o:[['Con clamato',15],['Con camarón',35]]}]},
    {n:'Agua de horchata',d:'De arroz, con canela',p:32,f:'horchata',ops:[agua]},
    {n:'Refresco',d:'Elige el sabor',p:32,f:'refresco',ops:[sabores]},
    {n:'Agua de jamaica',d:'Medio litro o litro',p:32,ops:[agua]}]}]},

 cafe:{kick:'Cafetería',estrella:['capuchino',184,.777],hrs:[[1,5,'7:30','21:00'],[6,0,'8:30','21:00']],
  cats:[
   {t:'Café caliente',items:[
    {n:'Latte',d:'Espresso doble con leche vaporizada',p:62,f:'latte',dest:1,ops:[vaso,leche,shot]},
    {n:'Café de olla',d:'Con canela y piloncillo',p:48,f:'cafeolla'},
    {n:'Americano',d:'Espresso con agua caliente',p:45,ops:[vaso]},
    {n:'Capuchino',d:'Espresso, leche y espuma',p:60,f:'capuchino',ops:[vaso,leche,shot]},
    {n:'Espresso',d:'Sencillo o doble',p:40,ops:[{t:'Tamaño',o:[['Sencillo',0],['Doble',12]]}]},
    {n:'Chocolate caliente',d:'Con leche',p:65,ops:[leche]}]},
   {t:'Fríos',items:[
    {n:'Cold brew',d:'Café extraído en frío, con hielo',p:68,f:'coldbrew',ops:[vasoFrio]},
    {n:'Latte frío',d:'Espresso, leche y hielo',p:72,f:'frappe2',ops:[vasoFrio,leche]},
    {n:'Latte frío de caramelo',d:'Espresso, leche, caramelo y hielo',p:78,f:'frappe',ops:[vasoFrio,leche]},
    {n:'Frappé',d:'Licuado con hielo y crema batida',p:82,ops:[{t:'Sabor',o:[['Moka',0],['Caramelo',0],['Vainilla',0]]}]}]},
   {t:'Pan y postres',items:[
    {n:'Croissant',d:'De mantequilla',p:58,f:'croissant',dest:1,ops:[{t:'Preparación',o:[['Natural',0],['Con jamón y queso',27]]}]},
    {n:'Pan tostado',d:'Rebanada gruesa con mantequilla',p:52,f:'pan',ops:[{t:'Extras',varios:1,o:[['Mermelada',10],['Miel',8]]}]},
    {n:'Concha',d:'De vainilla o chocolate',p:28,ops:[{t:'Sabor',o:[['Vainilla',0],['Chocolate',0]]}]},
    {n:'Cheesecake',d:'Rebanada, con base de galleta',p:85}]},
   {t:'Desayunos',nota:'Hasta la 1 p.m.',items:[
    {n:'Hot cakes',d:'Orden de cuatro, con frutos rojos y miel de maple',p:115,f:'hotcakes'},
    {n:'Chilaquiles',d:'Con crema, queso fresco y cebolla',p:118,f:'chilaquiles',ops:[{t:'Salsa',o:[['Roja',0],['Verde',0]]},{t:'Acompañados de',o:[['Solos',0],['Huevo estrellado',15],['Pollo deshebrado',25]]}]},
    {n:'Molletes',d:'Con frijoles, queso y pico de gallo',p:95}]}]},

 pizza:{kick:'Pizzería',estrella:['margarita',168,1.037],hrs:[[0,6,'13:00','23:00']],
  cats:[
   {t:'Pizzas',nota:'Precio de la mediana; elige tamaño y orilla al agregarla.',items:[
    {n:'Pepperoni',d:'Salsa de jitomate, mozzarella y pepperoni',p:189,f:'pepperoni',dest:1,ops:pz},
    {n:'Hawaiana',d:'Jamón y piña',p:189,f:'hawaiana',ops:pz},
    {n:'Cuatro quesos',d:'Mozzarella, manchego, parmesano y queso crema',p:209,f:'cuatroquesos',ops:pz},
    {n:'Margarita',d:'Jitomate, mozzarella y albahaca',p:179,f:'margarita',ops:pz},
    {n:'Mexicana',d:'Chorizo, frijoles, cebolla y jalapeño',p:209,ops:pz},
    {n:'Vegetariana',d:'Champiñones, pimiento, cebolla y aceitunas',p:199,ops:pz},
    {n:'Mitad y mitad',d:'Dos sabores en una misma pizza',p:209,ops:[{t:'Primera mitad',o:mitades},{t:'Segunda mitad',o:[mitades[1],mitades[0]].concat(mitades.slice(2))},pizzaT,orilla]}]},
   {t:'Entradas y pastas',items:[
    {n:'Pan de ajo con queso',d:'Seis piezas, gratinado',p:75},
    {n:'Alitas',d:'Con apio, zanahoria y aderezo',p:165,ops:[{t:'Orden',o:[['10 piezas',0],['20 piezas',134]]},{t:'Salsa',o:[['BBQ',0],['Búfalo',0],['Mango habanero',0]]}]},
    {n:'Lasaña',d:'De carne, gratinada',p:148},
    {n:'Ensalada César',d:'Lechuga, crutones y parmesano',p:95,ops:[{t:'Extras',varios:1,o:[['Con pollo a la plancha',35]]}]}]},
   {t:'Postres y bebidas',items:[
    {n:'Refresco',d:'Individual o familiar',p:30,f:'refresco',ops:[{t:'Tamaño',o:[['Individual, 500 ml',0],['Familiar, 2 litros',25]]},sabores]},
    {n:'Agua de horchata',d:'De arroz, con canela',p:30,f:'horchata',ops:[agua]},
    {n:'Cheesecake',d:'Rebanada, con base de galleta',p:78}]}]}
};
})();
