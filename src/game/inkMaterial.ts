import * as THREE from 'three';

// Preserve the photographic pigment while simplifying light into ink-wash planes.
// Use bind-space coordinates so the woven detail follows the skinned garment.
export function finishCharacterMaterial(material: THREE.MeshStandardMaterial, cloth: boolean) {
  if (material.map) {
    material.map.anisotropy = 8;
    material.map.needsUpdate = true;
  }
  const atlas = material.name === 'moon-silk';
  material.customProgramCacheKey = () =>
    (atlas ? 'silk4k-' : '') + (cloth ? 'woven-ink' : 'painted-ink');
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vTailor;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTailor = position;',
      );
    shader.fragmentShader =
      'varying vec3 vTailor;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float pigment = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
      diffuseColor.rgb = max(vec3(0.), mix(vec3(pigment),diffuseColor.rgb,1.22));
      ${
        cloth
          ? `
        vec2 thread = vec2(vTailor.x + .68*vTailor.z, vTailor.y) * 570.;
        vec2 coverage = 1. - smoothstep(vec2(.45),vec2(3.),fwidth(thread));
        float twill = dot(sin(thread), coverage) * .035;
        diffuseColor.rgb *= 1. + twill;
        float radius = length(vTailor.xz);
        float theta = atan(vTailor.z,vTailor.x);
        float seam = vTailor.y + .024*sin(theta*10.) + .007*sin(theta*20.);
        float width = max(fwidth(seam),.0001);
        float piping = 1.-smoothstep(.001,.002+width,abs(abs(seam-.516)-.009));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.57,.36,.135),
          piping * smoothstep(.19,.26,radius) * .66);
      `
          : ''
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float exposureInk = dot(normal,normalize(vec3(-.5,.82,.46)));
      float litInk = smoothstep(.025,.105,exposureInk);
      float edgeInk = 1.-max(0.,dot(normal,normalize(vViewPosition)));
      vec3 coolShadow = vec3(.56,.63,.79);
      outgoingLight *= mix(coolShadow,vec3(1.08,1.035,.99),litInk);
      outgoingLight += vec3(.19,.24,.32)*smoothstep(.55,.84,edgeInk)*litInk;
      ${
        atlas
          ? `
      // Only the upper left island contains skin. Keep inked eyes legible in shadow.
      if (vMapUv.x < .5 && vMapUv.y > .5) {
        vec3 faceTone = diffuseColor.rgb * mix(vec3(.77,.66,.73), vec3(1.12,1.03,.98), litInk);
        outgoingLight = mix(outgoingLight, faceTone + totalEmissiveRadiance, .65);
      }
      `
          : ''
      }
      outgoingLight *= 1.-.72*smoothstep(.83,.96,edgeInk);
      if (isOrthographic) {
        float rim = smoothstep(.38,.87,1.-abs(normal.z));
        vec3 wash = diffuseColor.rgb * mix(vec3(.65,.74,.88),vec3(1.36,1.23,1.04),litInk);
        outgoingLight = mix(outgoingLight, wash + totalEmissiveRadiance, .53);
        outgoingLight += vec3(.37,.27,.16) * rim * smoothstep(-.22,.62,normal.y);
      }
      #include <opaque_fragment>
    `,
        );
  };
}
