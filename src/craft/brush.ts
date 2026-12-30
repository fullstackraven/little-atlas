import { Vector3, type MeshStandardMaterial } from 'three'

// Compare local directions just as Terrain.stroke does. The visible land
// and water fragments supply the relief, perspective and occlusion for free.
export function brushOutline(
  draw: () => void,
  ...materials: MeshStandardMaterial[]
) {
  const center = { value: new Vector3() }
  const edge = { value: 2 }
  for (const material of materials) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.brushCenter = center
      shader.uniforms.brushEdge = edge
      shader.vertexShader =
        'varying vec3 brushPosition;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nbrushPosition = position;',
        )
      shader.fragmentShader =
        `
        varying vec3 brushPosition;
        uniform vec3 brushCenter;
        uniform float brushEdge;
      ` +
        shader.fragmentShader.replace(
          '#include <colorspace_fragment>',
          `
        #include <colorspace_fragment>
        if (brushEdge <= 1.0) {
          float d = dot(normalize(brushPosition), brushCenter) - brushEdge;
          float pixels = abs(d) / max(fwidth(d), 0.000001);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.05,.15,.23), .42 * (1.0-smoothstep(2.,3.,pixels)));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.,.98,.84), .95 * (1.0-smoothstep(.8,1.8,pixels)));
        }
      `,
        )
    }
  }
  return (point?: Vector3, radius = 0) => {
    if (!point && edge.value > 1) return
    if (point) center.value.copy(point)
    edge.value = point ? Math.cos(radius) : 2
    draw()
  }
}
