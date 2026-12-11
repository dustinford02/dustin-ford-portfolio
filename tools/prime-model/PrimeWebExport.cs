// 2026-12-04: exports the posed Prime (same pose and signal state as the portfolio renders) as a static glTF 2.0 for the
// portfolio's three.js viewer. Scratch tool, copy project only. Skinned meshes are baked in the current pose; every
// enabled renderer under the body (floor ring and info panel excluded) becomes one mesh. Unity is left-handed (+Z forward);
// glTF is right-handed and models face +Z, so with the body facing Unity -Z the conversion is (x, y, z) -> (x, y, -z)
// (a mirror, so triangle winding is flipped). Origin: body centre on the floor. Textures: source files copied as they are
// (post-processing to web WebP/metal-rough is done in Node). Material parameters are written as glTF PBR plus "extras"
// with the raw Unity values, so nothing is guessed silently.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEngine;
using SingenixPrime;

namespace PrimePortfolio
{
    public static partial class PrimePortfolioRender
    {
        sealed class GPrim { public int Mat; public int Idx; }
        sealed class GMesh { public string Name; public int Pos, Nrm, Uv = -1; public List<GPrim> Prims = new List<GPrim>(); }

        static void ExportWeb(Transform root, Vector3 fwd)
        {
            if (Vector3.Dot(fwd, Vector3.back) < 0.999f) { L("export: FAIL body forward " + fwd.ToString("F3") + " is not -Z"); return; }
            string dir = Path.Combine(s_out, "web-export");
            Directory.CreateDirectory(dir);
            var set = Bake();
            try
            {
                var renderers = new List<(Renderer r, Mesh m)>();
                var ring = s_bodyTop.GetComponentInChildren<PrimeFloorRing>(true);
                foreach (var go in set.Gos) renderers.Add((go.GetComponent<Renderer>(), go.GetComponent<MeshFilter>().sharedMesh));
                foreach (var mr in s_bodyTop.GetComponentsInChildren<MeshRenderer>(false))
                {
                    if (set.Gos.Contains(mr.gameObject) || !mr.enabled || !mr.gameObject.activeInHierarchy) continue;
                    if (ring != null && mr.transform.IsChildOf(ring.transform)) continue;
                    var mf = mr.GetComponent<MeshFilter>();
                    if (mf == null || mf.sharedMesh == null) continue;
                    renderers.Add((mr, mf.sharedMesh));
                }
                var bounds = BodyBounds(set);
                float floorY = s_bodyTop.position.y;
                Vector3 origin = new Vector3(bounds.center.x, floorY, bounds.center.z);
                L("export: " + renderers.Count + " renderers; origin " + origin.ToString("F3") + "; bounds " + bounds.size.ToString("F3"));

                var bin = new MemoryStream();
                var accessors = new List<string>(); var views = new List<string>();
                var mats = new List<Material>(); var meshes = new List<GMesh>();
                int AddView(byte[] data, int target)
                {
                    while (bin.Length % 4 != 0) bin.WriteByte(0);
                    long off = bin.Length; bin.Write(data, 0, data.Length);
                    views.Add("{\"buffer\":0,\"byteOffset\":" + off + ",\"byteLength\":" + data.Length + (target > 0 ? ",\"target\":" + target : "") + "}");
                    return views.Count - 1;
                }
                int AddFloats(float[] f, int comps, string type, bool minmax)
                {
                    var b = new byte[f.Length * 4]; Buffer.BlockCopy(f, 0, b, 0, b.Length);
                    int v = AddView(b, 34962); int count = f.Length / comps; string mm = "";
                    if (minmax)
                    {
                        var mn = new float[comps]; var mx = new float[comps];
                        for (int c = 0; c < comps; c++) { mn[c] = float.MaxValue; mx[c] = float.MinValue; }
                        for (int i = 0; i < f.Length; i++) { int c = i % comps; mn[c] = Math.Min(mn[c], f[i]); mx[c] = Math.Max(mx[c], f[i]); }
                        mm = ",\"min\":[" + string.Join(",", mn.Select(x => x.ToString("R", Inv))) + "],\"max\":[" + string.Join(",", mx.Select(x => x.ToString("R", Inv))) + "]";
                    }
                    accessors.Add("{\"bufferView\":" + v + ",\"componentType\":5126,\"count\":" + count + ",\"type\":\"" + type + "\"" + mm + "}");
                    return accessors.Count - 1;
                }
                int AddIdx(int[] idx)
                {
                    var b = new byte[idx.Length * 4]; Buffer.BlockCopy(idx, 0, b, 0, b.Length);
                    int v = AddView(b, 34963);
                    accessors.Add("{\"bufferView\":" + v + ",\"componentType\":5125,\"count\":" + idx.Length + ",\"type\":\"SCALAR\"}");
                    return accessors.Count - 1;
                }

                foreach (var (r, m) in renderers)
                {
                    var M = r.transform.localToWorldMatrix;
                    var N = M.inverse.transpose;
                    var vs = m.vertices; var ns = m.normals; var uvs = m.uv;
                    var pos = new float[vs.Length * 3]; var nrm = new float[vs.Length * 3];
                    for (int i = 0; i < vs.Length; i++)
                    {
                        var p = M.MultiplyPoint3x4(vs[i]) - origin;
                        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = -p.z;
                        var n = (ns.Length == vs.Length ? N.MultiplyVector(ns[i]) : Vector3.up).normalized;
                        nrm[i * 3] = n.x; nrm[i * 3 + 1] = n.y; nrm[i * 3 + 2] = -n.z;
                    }
                    var gm = new GMesh { Name = r.name.Replace("bake_", ""), Pos = AddFloats(pos, 3, "VEC3", true), Nrm = AddFloats(nrm, 3, "VEC3", false) };
                    if (uvs != null && uvs.Length == vs.Length)
                    {
                        var uv = new float[vs.Length * 2];
                        for (int i = 0; i < vs.Length; i++) { uv[i * 2] = uvs[i].x; uv[i * 2 + 1] = 1f - uvs[i].y; }
                        gm.Uv = AddFloats(uv, 2, "VEC2", false);
                    }
                    var sms = r.sharedMaterials;
                    for (int s = 0; s < m.subMeshCount; s++)
                    {
                        var tri = m.GetTriangles(s);
                        if (tri.Length == 0) continue;
                        for (int i = 0; i < tri.Length; i += 3) { int t = tri[i + 1]; tri[i + 1] = tri[i + 2]; tri[i + 2] = t; }
                        var mat = s < sms.Length ? sms[s] : sms.LastOrDefault();
                        int mi = mat == null ? -1 : mats.IndexOf(mat);
                        if (mat != null && mi < 0) { mats.Add(mat); mi = mats.Count - 1; }
                        gm.Prims.Add(new GPrim { Mat = mi, Idx = AddIdx(tri) });
                    }
                    meshes.Add(gm);
                    L("export mesh " + gm.Name + ": " + vs.Length + " verts, " + m.subMeshCount + " submeshes, uv " + (gm.Uv >= 0)
                      + ", materials " + string.Join("|", sms.Select(x => x == null ? "null" : x.name + "<" + x.shader.name + ">")));
                }

                // Materials and textures.
                var images = new List<string>(); var textures = new List<string>(); var texIndex = new Dictionary<Texture, int>();
                int Tex(Texture t, string role)
                {
                    if (t == null) return -1;
                    if (texIndex.TryGetValue(t, out int ti)) return ti;
                    string src = AssetDatabase.GetAssetPath(t); string ext = Path.GetExtension(src).ToLowerInvariant();
                    string name = "tex-" + images.Count + "-" + Safe(t.name) + (ext == ".png" || ext == ".jpg" || ext == ".jpeg" ? ext : ".png");
                    string dst = Path.Combine(dir, name);
                    if (ext == ".png" || ext == ".jpg" || ext == ".jpeg") File.Copy(Path.GetFullPath(src), dst, true);
                    else File.WriteAllBytes(dst, ReadBack(t, role == "normal"));
                    L("export texture " + role + " '" + t.name + "' " + t.width + "x" + t.height + " from '" + src + "' -> " + name);
                    images.Add("{\"uri\":\"" + name + "\"}");
                    textures.Add("{\"source\":" + (images.Count - 1) + "}");
                    texIndex[t] = textures.Count - 1; return textures.Count - 1;
                }
                var matJson = new List<string>();
                foreach (var mat in mats)
                {
                    var sb = new StringBuilder("{\"name\":\"" + Safe(mat.name) + "\",\"pbrMetallicRoughness\":{");
                    Color bc = mat.HasProperty("_BaseColor") ? mat.GetColor("_BaseColor") : mat.HasProperty("_Color") ? mat.GetColor("_Color") : Color.white;
                    Color lin = bc.linear;
                    sb.Append("\"baseColorFactor\":[" + F(lin.r) + "," + F(lin.g) + "," + F(lin.b) + "," + F(bc.a) + "]");
                    Texture baseTex = mat.HasProperty("_BaseMap") ? mat.GetTexture("_BaseMap") : mat.HasProperty("_MainTex") ? mat.GetTexture("_MainTex") : null;
                    int bt = Tex(baseTex, "base"); if (bt >= 0) sb.Append(",\"baseColorTexture\":{\"index\":" + bt + "}");
                    float metal = mat.HasProperty("_Metallic") ? mat.GetFloat("_Metallic") : 0f;
                    float smooth = mat.HasProperty("_Smoothness") ? mat.GetFloat("_Smoothness") : mat.HasProperty("_Glossiness") ? mat.GetFloat("_Glossiness") : 0.5f;
                    Texture ms = mat.HasProperty("_MetallicGlossMap") ? mat.GetTexture("_MetallicGlossMap") : null;
                    int mt = Tex(ms, "metallicSmoothness");
                    sb.Append(",\"metallicFactor\":" + F(mt >= 0 ? 1f : metal) + ",\"roughnessFactor\":" + F(mt >= 0 ? 1f : 1f - smooth));
                    if (mt >= 0) sb.Append(",\"metallicRoughnessTexture\":{\"index\":" + mt + "}");
                    sb.Append("}");
                    Texture nt = mat.HasProperty("_BumpMap") ? mat.GetTexture("_BumpMap") : null;
                    int ni = Tex(nt, "normal"); if (ni >= 0) sb.Append(",\"normalTexture\":{\"index\":" + ni + ",\"scale\":" + F(mat.HasProperty("_BumpScale") ? mat.GetFloat("_BumpScale") : 1f) + "}");
                    bool emissive = mat.IsKeywordEnabled("_EMISSION") || mat.shader.name.Contains("Glow");
                    Color ec = mat.HasProperty("_EmissionColor") ? mat.GetColor("_EmissionColor") : Color.black;
                    if (emissive && ec.maxColorComponent > 0.001f)
                    {
                        // 2026-12-10: HDR fix. The stored colour is sRGB-encoded per channel (also above 1); convert first, then split
                        // the linear value into a factor <= 1 and KHR_materials_emissive_strength. (Was (ec / k).linear.)
                        Color el = ec.linear; float k = Mathf.Max(1f, el.maxColorComponent); Color e = el / k;
                        sb.Append(",\"emissiveFactor\":[" + F(e.r) + "," + F(e.g) + "," + F(e.b) + "]");
                        if (k > 1f) sb.Append(",\"extensions\":{\"KHR_materials_emissive_strength\":{\"emissiveStrength\":" + F(k) + "}}");
                    }
                    // Raw Unity values for the Node post-process (smoothness scale, keywords, all colour and float props).
                    var ex = new List<string> { "\"shader\":\"" + mat.shader.name + "\"", "\"smoothness\":" + F(smooth), "\"metallic\":" + F(metal),
                        "\"keywords\":[" + string.Join(",", mat.shaderKeywords.Select(x => "\"" + x + "\"")) + "]" };
                    var sh = mat.shader;
                    for (int i = 0; i < sh.GetPropertyCount(); i++)
                    {
                        string pn = sh.GetPropertyName(i); var pt = sh.GetPropertyType(i);
                        if (pt == UnityEngine.Rendering.ShaderPropertyType.Color) { var c = mat.GetColor(pn); ex.Add("\"" + pn + "\":[" + F(c.r) + "," + F(c.g) + "," + F(c.b) + "," + F(c.a) + "]"); }
                        else if (pt == UnityEngine.Rendering.ShaderPropertyType.Float || pt == UnityEngine.Rendering.ShaderPropertyType.Range) ex.Add("\"" + pn + "\":" + F(mat.GetFloat(pn)));
                    }
                    sb.Append(",\"extras\":{" + string.Join(",", ex) + "}}");
                    matJson.Add(sb.ToString());
                    L("export material " + mat.name + " <" + mat.shader.name + "> base " + bc + " metal " + metal + " smooth " + smooth + " emission " + ec + " keywords " + string.Join(" ", mat.shaderKeywords));
                }

                var meshJson = meshes.Select(g => "{\"name\":\"" + Safe(g.Name) + "\",\"primitives\":[" + string.Join(",", g.Prims.Select(p =>
                    "{\"attributes\":{\"POSITION\":" + g.Pos + ",\"NORMAL\":" + g.Nrm + (g.Uv >= 0 ? ",\"TEXCOORD_0\":" + g.Uv : "") + "},\"indices\":" + p.Idx
                    + (p.Mat >= 0 ? ",\"material\":" + p.Mat : "") + "}")) + "]}").ToList();
                var nodes = meshes.Select((g, i) => "{\"name\":\"" + Safe(g.Name) + "\",\"mesh\":" + i + "}").ToList();
                var json = "{\"asset\":{\"version\":\"2.0\",\"generator\":\"PrimePortfolio.ExportWeb 2026-12-10\"},"
                    + "\"extensionsUsed\":[\"KHR_materials_emissive_strength\"],"
                    + "\"scene\":0,\"scenes\":[{\"nodes\":[" + string.Join(",", Enumerable.Range(0, nodes.Count)) + "]}],"
                    + "\"nodes\":[" + string.Join(",", nodes) + "],\"meshes\":[" + string.Join(",", meshJson) + "],"
                    + "\"materials\":[" + string.Join(",", matJson) + "],"
                    + (textures.Count > 0 ? "\"textures\":[" + string.Join(",", textures) + "],\"images\":[" + string.Join(",", images) + "]," : "")
                    + "\"accessors\":[" + string.Join(",", accessors) + "],\"bufferViews\":[" + string.Join(",", views) + "],"
                    + "\"buffers\":[{\"uri\":\"prime-unity.bin\",\"byteLength\":" + bin.Length + "}]}";
                File.WriteAllBytes(Path.Combine(dir, "prime-unity.bin"), bin.ToArray());
                File.WriteAllText(Path.Combine(dir, "prime-unity.gltf"), json);
                L("export: wrote " + Path.Combine(dir, "prime-unity.gltf") + " (" + bin.Length + " B bin, " + meshes.Count + " meshes, " + mats.Count + " materials, " + images.Count + " images)");
            }
            catch (Exception e) { L("export: FAILED " + e); }
            finally { DestroyBakes(set); }
        }

        static string F(float v) => v.ToString("0.######", Inv);
        static string Safe(string s) => new string(s.Select(c => char.IsLetterOrDigit(c) || c == '_' || c == '-' ? c : '_').ToArray());

        static byte[] ReadBack(Texture t, bool normal)
        {
            var rt = RenderTexture.GetTemporary(t.width, t.height, 0, RenderTextureFormat.ARGB32, normal ? RenderTextureReadWrite.Linear : RenderTextureReadWrite.sRGB);
            Graphics.Blit(t, rt);
            var prev = RenderTexture.active; RenderTexture.active = rt;
            var tex = new Texture2D(t.width, t.height, TextureFormat.RGBA32, false, normal);
            tex.ReadPixels(new Rect(0, 0, t.width, t.height), 0, 0); tex.Apply();
            RenderTexture.active = prev; RenderTexture.ReleaseTemporary(rt);
            var png = tex.EncodeToPNG(); UnityEngine.Object.DestroyImmediate(tex); return png;
        }
    }
}
