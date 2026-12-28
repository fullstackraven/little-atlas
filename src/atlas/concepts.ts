export const concepts = {
  Earth:
    'Earth is our home planet, the third planet from the Sun. It is almost a ball, a little wider around the middle than from pole to pole.',
  Equator:
    'Imagine a belt around Earth halfway between the poles. This is the Equator, at zero degrees latitude.',
  'Northern Hemisphere':
    'Everything north of the Equator belongs to this half of Earth. All of Europe is here.',
  'Southern Hemisphere':
    'This half stretches south from the Equator. It includes all of Antarctica.',
  'Eastern Hemisphere':
    'From the Prime Meridian, travel east to the 180° meridian. This half includes Australia.',
  'Western Hemisphere':
    'From the Prime Meridian, travel west to the 180° meridian. Most of the Americas are on this side.',
  'Prime Meridian':
    'This line joins the poles at zero degrees longitude. It passes near Greenwich in London.',
  'International Date Line':
    'Cross this line going west and the calendar jumps ahead a day. It bends around islands in the Pacific, so it does not exactly follow 180° longitude.',
  Latitude:
    'How far north or south are you? Latitude measures that angle in degrees from the Equator. Lines of equal latitude run side by side like hoops.',
  Longitude:
    'How far east or west are you from the Prime Meridian? Longitude measures that angle. Lines of equal longitude meet at the poles.',
  North:
    'Follow a line of longitude toward the North Pole. A compass needle points near this direction in many places, but magnetic north can differ from true north.',
  South:
    'South leads toward the South Pole. If you face north, south is behind you.',
  East: 'Face north and stretch out your right hand. It points east, the side of the sky where the Sun usually rises.',
  West: 'Face north and stretch out your left hand. It points west, where the Sun usually sets.',
  'Earth’s axis':
    'Imagine a stick through Earth from pole to pole. Earth spins around this invisible line. It leans about 23.4° away from a line straight up from the flat plane of its orbit.',
  'Earth’s rotation':
    'Earth turns from west to east. This spin is called rotation. From one noon to the next takes about 24 hours.',
  'Earth’s orbit':
    'Earth travels around the Sun. Its path is an orbit. One whole trip, or revolution, takes about 365¼ days.',
  'Day and night':
    'The Sun lights one half of Earth at a time. As Earth spins, your home turns into sunlight for day and away for night.',
  Mountains:
    'Mountains rise high above nearby land. Where great pieces of Earth’s crust push together, rock can fold and rise, as in the Himalayas.',
  Valleys:
    'A valley is low land between hills or mountains. Rivers can cut V-shaped valleys. Moving ice can carve wider U-shaped ones.',
  Rivers:
    'A river flows downhill in a channel. Smaller streams join it along the way. The Nile carries water to the Mediterranean Sea.',
  Lakes:
    'A lake is water held in a hollow surrounded by land. Most lakes have fresh water, but some are salty.',
  Oceans:
    'The oceans form one connected body of salt water covering about 71% of Earth. That is more than seven squares out of ten.',
  Islands:
    'An island is land with water all around it. Some islands grow when volcanoes rise out of the ocean.',
  Peninsulas:
    'Water surrounds a peninsula on most sides. One part still joins a larger piece of land. Look for Italy’s boot.',
  Deserts:
    'A desert gets very little rain or snow. Deserts can be hot like the Sahara or cold like Antarctica.',
  Plains:
    'A plain is a broad stretch of mostly flat land. Rivers can build plains by leaving behind sand and mud.',
  Plateaus:
    'A plateau is a wide area of raised land with a fairly flat top. The Tibetan Plateau rises high above the plains of Asia.',
  Forests:
    'A forest is a place where many trees grow together. Forests can be warm and rainy or snowy and cold.',
  Glaciers:
    'When layers of snow press together over many years, they can form thick ice. A glacier is a mass of ice that slowly moves.',
}
export type Concept = keyof typeof concepts
