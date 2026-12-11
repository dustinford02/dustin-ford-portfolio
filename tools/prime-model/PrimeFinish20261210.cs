// 2026-12-10 Prime finish (Unity project copy made for this finish only; never the source project). Batch entry:
//   -executeMethod PrimePortfolio.PrimeFinish20261210.Run -finishLog <file>
// Makes NEW assets in Assets/Prime/Finish20261210 (and the two plate meshes in Assets/Prime/MasterV2/ShouldersC, where the
// body check expects them), assigns them to the body in SampleScene and saves the scene. Source assets are not modified.
//  1 Body: finished base colour + metallic/smoothness textures (made by tools/finish-20261210/gen-textures.mjs), _Smoothness 1.
//  2 Plates: gold submesh triangles that face up move to a third submesh with a new chrome material (vertices unchanged).
//    Navy plate: satin (new material).
//  3 Forearm bars: copies 1.15x wider (pass 2; pass 1 was 1.35x) and 1.05x longer; new near-black matte material, no emission.
//  4 Visor band: copy 0.84x the height, smooth outward normals; new lit material (brass-white base + low emission).
//  5 Chest lens disc: copy 0.79x the diameter; new lit material.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using SingenixPrime;

namespace PrimePortfolio
{
    public static class PrimeFinish20261210
    {
        const string Dir = "Assets/Prime/Finish20261210";
        const string PlateDir = "Assets/Prime/MasterV2/ShouldersC";
        const string ScenePath = "Assets/Scenes/SampleScene.unity";
        static readonly CultureInfo Inv = CultureInfo.InvariantCulture;
        static readonly StringBuilder Log = new StringBuilder();
        static void L(string m) { Log.AppendLine(m); }

        public static void Run()
        {
            int code = 1;
            string logPath = Arg("-finishLog", Path.GetFullPath(Path.Combine(Application.dataPath, "..", "renders", "finish-log.txt")));
            try { code = Finish() ? 0 : 1; }
            catch (Exception e) { L("FAILED: " + e); }
            finally
            {
                L(code == 0 ? "finish ok" : "finish FAILED");
                try { Directory.CreateDirectory(Path.GetDirectoryName(logPath)); File.WriteAllText(logPath, Log.ToString()); } catch { }
                Debug.Log("[PrimeFinish20261210]\n" + Log);
            }
            if (Application.isBatchMode) EditorApplication.Exit(code);
        }

        static string Arg(string name, string fallback)
        {
            var a = Environment.GetCommandLineArgs();
            for (int i = 0; i < a.Length - 1; i++) if (a[i] == name) return a[i + 1];
            return fallback;
        }

        static string C(Color c) => "(" + c.r.ToString("0.####", Inv) + "," + c.g.ToString("0.####", Inv) + "," + c.b.ToString("0.####", Inv) + ")";
        static string Desc(Material m)
        {
            if (m == null) return "null";
            var s = m.name + " <" + m.shader.name + ">";
            if (m.HasProperty("_BaseColor")) s += " base " + C(m.GetColor("_BaseColor"));
            if (m.HasProperty("_Metallic")) s += " metal " + m.GetFloat("_Metallic").ToString("0.###", Inv);
            if (m.HasProperty("_Smoothness")) s += " smooth " + m.GetFloat("_Smoothness").ToString("0.###", Inv);
            if (m.HasProperty("_EmissionColor")) s += " emission " + C(m.GetColor("_EmissionColor"));
            if (m.HasProperty("_BaseMap") && m.GetTexture("_BaseMap") != null) s += " baseMap " + AssetDatabase.GetAssetPath(m.GetTexture("_BaseMap"));
            if (m.HasProperty("_MetallicGlossMap") && m.GetTexture("_MetallicGlossMap") != null) s += " msMap " + AssetDatabase.GetAssetPath(m.GetTexture("_MetallicGlossMap"));
            s += " keywords [" + string.Join(" ", m.shaderKeywords) + "]";
            return s;
        }

        static Color Lin(float r, float g, float b) => new Color(r, g, b, 1f).gamma;   // linear value -> stored (sRGB) property value

        static Material Save(Material m, string name)
        {
            string path = Dir + "/" + name + ".mat";
            Quarantine(path);
            m.name = name; AssetDatabase.CreateAsset(m, path); return m;
        }

        // Nothing is deleted: an asset of this script's own from an earlier run is moved to Finish20261210/quarantine (logged).
        static void Quarantine(string path)
        {
            if (AssetDatabase.LoadMainAssetAtPath(path) == null) return;
            string q = Dir + "/quarantine"; if (!AssetDatabase.IsValidFolder(q)) AssetDatabase.CreateFolder(Dir, "quarantine");
            string dst = q + "/" + DateTime.UtcNow.ToString("yyyyMMddTHHmmss", Inv) + "-" + Path.GetFileName(path);
            string err = AssetDatabase.MoveAsset(path, dst);
            L("quarantine: " + path + " -> " + dst + (string.IsNullOrEmpty(err) ? "" : " ERROR " + err));
            File.AppendAllText(Path.Combine(Application.dataPath, "Prime/Finish20261210/QUARANTINE-LOG.txt"), DateTime.UtcNow.ToString("u", Inv) + " moved " + path + " -> " + dst + "\n");
        }

        static Material LitFrom(Material template, string name, Color baseStored, Color emisStored, float smooth, float metal)
        {
            var lit = Shader.Find("Universal Render Pipeline/Lit");
            var m = template != null && template.shader == lit ? new Material(template) : new Material(lit);
            m.SetColor("_BaseColor", baseStored); m.SetFloat("_Smoothness", smooth); m.SetFloat("_Metallic", metal);
            if (emisStored.maxColorComponent > 0f)
            {
                m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", emisStored);
                m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive; // URP keeps _EMISSION only with an AnyEmissive GI flag (fixed 2026-12-11; was None, which dropped the keyword on import)
            }
            else { m.DisableKeyword("_EMISSION"); m.SetColor("_EmissionColor", Color.black); m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.EmissiveIsBlack; }
            return Save(m, name);
        }

        static Texture2D ImportLike(string path, string like)
        {
            AssetDatabase.ImportAsset(path, ImportAssetOptions.ForceSynchronousImport);
            var src = (TextureImporter)AssetImporter.GetAtPath(like); var dst = (TextureImporter)AssetImporter.GetAtPath(path);
            var s = new TextureImporterSettings(); src.ReadTextureSettings(s); dst.SetTextureSettings(s);
            dst.maxTextureSize = src.maxTextureSize; dst.textureCompression = src.textureCompression; dst.compressionQuality = src.compressionQuality;
            dst.SaveAndReimport();
            var t = AssetDatabase.LoadAssetAtPath<Texture2D>(path);
            L("texture " + path + " imported like " + like + ": " + t.width + "x" + t.height + " sRGB " + dst.sRGBTexture + " max " + dst.maxTextureSize);
            return t;
        }

        // Mesh space -> world space affine map of a renderer's mesh, fitted by least squares on its current (edit) pose.
        sealed class Affine { public Matrix4x4 M, Inv; public float Rms; }
        static Vector3[] World(Renderer r, Mesh src)
        {
            if (r is SkinnedMeshRenderer smr)
            {
                var baked = new Mesh(); smr.BakeMesh(baked, true);
                var T = Matrix4x4.TRS(smr.transform.position, smr.transform.rotation, Vector3.one);
                var w = baked.vertices.Select(v => T.MultiplyPoint3x4(v)).ToArray(); UnityEngine.Object.DestroyImmediate(baked); return w;
            }
            var M = r.transform.localToWorldMatrix; return src.vertices.Select(v => M.MultiplyPoint3x4(v)).ToArray();
        }
        static Affine Fit(Vector3[] v, Vector3[] w)
        {
            var A = new double[4, 4]; var B = new double[4, 3];
            for (int i = 0; i < v.Length; i++)
            {
                double[] x = { v[i].x, v[i].y, v[i].z, 1 };
                for (int a = 0; a < 4; a++) { for (int b = 0; b < 4; b++) A[a, b] += x[a] * x[b]; B[a, 0] += x[a] * w[i].x; B[a, 1] += x[a] * w[i].y; B[a, 2] += x[a] * w[i].z; }
            }
            for (int c = 0; c < 4; c++) // Gauss-Jordan with partial pivoting
            {
                int p = c; for (int r = c + 1; r < 4; r++) if (Math.Abs(A[r, c]) > Math.Abs(A[p, c])) p = r;
                for (int k = 0; k < 4; k++) { var t = A[c, k]; A[c, k] = A[p, k]; A[p, k] = t; } for (int k = 0; k < 3; k++) { var t = B[c, k]; B[c, k] = B[p, k]; B[p, k] = t; }
                double d = A[c, c]; for (int k = 0; k < 4; k++) A[c, k] /= d; for (int k = 0; k < 3; k++) B[c, k] /= d;
                for (int r = 0; r < 4; r++) if (r != c) { double f = A[r, c]; for (int k = 0; k < 4; k++) A[r, k] -= f * A[c, k]; for (int k = 0; k < 3; k++) B[r, k] -= f * B[c, k]; }
            }
            var M = Matrix4x4.identity;
            for (int row = 0; row < 3; row++) for (int col = 0; col < 4; col++) M[row, col] = (float)B[col, row];
            double e = 0; for (int i = 0; i < v.Length; i++) e += (M.MultiplyPoint3x4(v[i]) - w[i]).sqrMagnitude;
            return new Affine { M = M, Inv = M.inverse, Rms = (float)Math.Sqrt(e / Math.Max(1, v.Length)) };
        }
        static void Pca(Vector3[] w, out Vector3 c, out Vector3[] axes, out float[] ext)
        {
            c = Vector3.zero; foreach (var p in w) c += p; c /= w.Length;
            var S = new double[3, 3];
            foreach (var p in w) { var d = p - c; double[] q = { d.x, d.y, d.z }; for (int a = 0; a < 3; a++) for (int b = 0; b < 3; b++) S[a, b] += q[a] * q[b]; }
            // Jacobi eigen decomposition (3x3 symmetric)
            var V = new double[3, 3] { { 1, 0, 0 }, { 0, 1, 0 }, { 0, 0, 1 } };
            for (int it = 0; it < 50; it++)
            {
                int p = 0, q = 1; double mx = Math.Abs(S[0, 1]);
                if (Math.Abs(S[0, 2]) > mx) { p = 0; q = 2; mx = Math.Abs(S[0, 2]); }
                if (Math.Abs(S[1, 2]) > mx) { p = 1; q = 2; mx = Math.Abs(S[1, 2]); }
                if (mx < 1e-18) break;
                double th = 0.5 * Math.Atan2(2 * S[p, q], S[q, q] - S[p, p]); double cs = Math.Cos(th), sn = Math.Sin(th);
                for (int k = 0; k < 3; k++) { double a = S[k, p], b = S[k, q]; S[k, p] = cs * a - sn * b; S[k, q] = sn * a + cs * b; }
                for (int k = 0; k < 3; k++) { double a = S[p, k], b = S[q, k]; S[p, k] = cs * a - sn * b; S[q, k] = sn * a + cs * b; }
                for (int k = 0; k < 3; k++) { double a = V[k, p], b = V[k, q]; V[k, p] = cs * a - sn * b; V[k, q] = sn * a + cs * b; }
            }
            var idx = new[] { 0, 1, 2 }.OrderByDescending(i => S[i, i]).ToArray();
            axes = idx.Select(i => new Vector3((float)V[0, i], (float)V[1, i], (float)V[2, i]).normalized).ToArray();
            ext = new float[3];
            for (int k = 0; k < 3; k++) { float lo = float.MaxValue, hi = float.MinValue; foreach (var p in w) { float d = Vector3.Dot(p - c, axes[k]); lo = Mathf.Min(lo, d); hi = Mathf.Max(hi, d); } ext[k] = hi - lo; }
        }

        // Copy of `src` whose world-space vertices/normals are changed by `edit`, mapped back into mesh space.
        static Mesh Reshape(Renderer r, Mesh src, string assetPath, Func<Vector3[], Vector3[], (Vector3[], Vector3[])> edit)
        {
            var v = src.vertices; var n = src.normals; var w = World(r, src); var fit = Fit(v, w);
            var lin = fit.M; lin.SetColumn(3, new Vector4(0, 0, 0, 1));
            var nw = n.Select(x => lin.inverse.transpose.MultiplyVector(x).normalized).ToArray();
            var (w2, n2) = edit(w, nw);
            var m = UnityEngine.Object.Instantiate(src); m.name = Path.GetFileNameWithoutExtension(assetPath);
            m.vertices = w2.Select(p => fit.Inv.MultiplyPoint3x4(p)).ToArray();
            m.normals = n2.Select(x => lin.transpose.MultiplyVector(x).normalized).ToArray();
            m.RecalculateBounds();
            Quarantine(assetPath);
            AssetDatabase.CreateAsset(m, assetPath);
            L("mesh " + assetPath + " from " + src.name + " @ " + AssetDatabase.GetAssetPath(src) + ": " + v.Length + " verts, mesh->world fit rms " + fit.Rms.ToString("E2", Inv) + " m");
            return m;
        }

        static Vector3[] ScaleAxes(Vector3[] w, Vector3 c, Vector3[] ax, float[] s) =>
            w.Select(p => { var d = p - c; var o = c; for (int k = 0; k < 3; k++) o += ax[k] * (Vector3.Dot(d, ax[k]) * s[k]); return o; }).ToArray();
        static Vector3[] ScaleNormals(Vector3[] n, Vector3[] ax, float[] s) =>
            n.Select(x => { var o = Vector3.zero; for (int k = 0; k < 3; k++) o += ax[k] * (Vector3.Dot(x, ax[k]) / s[k]); return o.normalized; }).ToArray();
        static string E(float[] e) => string.Join(" x ", e.Select(x => x.ToString("0.0000", Inv)));

        static bool Finish()
        {
            L("PrimeFinish20261210 " + DateTime.UtcNow.ToString("u", Inv) + " project " + Path.GetFullPath(Path.Combine(Application.dataPath, "..")));
            if (!AssetDatabase.IsValidFolder(Dir)) { L("FAIL: " + Dir + " missing (textures must be generated first)"); return false; }
            var scene = EditorSceneManager.OpenScene(ScenePath, OpenSceneMode.Single);
            var signals = UnityEngine.Object.FindObjectsByType<PrimeSignalController>(FindObjectsInactive.Include, FindObjectsSortMode.None);
            if (signals.Length != 1) { L("FAIL: expected one PrimeSignalController, found " + signals.Length); return false; }
            var signal = signals[0]; signal.Init();
            var top = signal.transform.root;
            var renderers = top.GetComponentsInChildren<Renderer>(true);
            Material Find(string n) => renderers.SelectMany(r => r.sharedMaterials).FirstOrDefault(m => m != null && m.name == n);
            var map = new Dictionary<Material, Material>();

            // 1 Body
            var body = Find("PrimeBody");
            if (body == null) { L("FAIL: PrimeBody material not on the body"); return false; }
            string srcBase = AssetDatabase.GetAssetPath(body.GetTexture("_BaseMap")), srcMs = AssetDatabase.GetAssetPath(body.GetTexture("_MetallicGlossMap"));
            var tBase = ImportLike(Dir + "/PrimeBody_BaseColor_Finish.png", srcBase);
            var tMs = ImportLike(Dir + "/PrimeBody_MetallicSmoothness_Finish.png", srcMs);
            var bodyF = new Material(body); bodyF.SetTexture("_BaseMap", tBase); bodyF.SetTexture("_MetallicGlossMap", tMs); bodyF.SetFloat("_Smoothness", 1f);
            Save(bodyF, "PrimeBody_Finish"); map[body] = bodyF;
            L("material " + Desc(body) + "\n   -> " + Desc(bodyF) + "\n   (smoothness now in the map alpha: source alpha x region scale upper 0.8, legs 0.75, boots 0.35, head 1.0, chest 1.0; old effective = alpha x 0.55)");

            // 2 Plates: navy satin, gold kept, chrome new.
            var navy = Find("PrimeShoulderPlate_Navy"); var gold = Find("PrimeShoulderPlate_Gold");
            var navyF = LitFrom(navy, "PrimeShoulderPlate_Navy_Finish", Lin(0.035f, 0.078f, 0.185f), Color.black, 0.5f, navy.GetFloat("_Metallic")); // fix round 1: matched under the accepted ACES 1.2 studio
            map[navy] = navyF;
            var chrome = LitFrom(gold, "PrimeShoulderPlate_Chrome", Lin(0.97f, 0.95f, 0.90f), Color.black, 0.45f, 1f); // fix round 1: smoothness 0.45 (pass 2 0.65, pass 1 0.8): broader catch-lights
            var goldF = LitFrom(gold, "PrimeShoulderPlate_Gold_Finish", Lin(0.8f, 0.5f, 0.18f), Color.black, gold.GetFloat("_Smoothness"), gold.GetFloat("_Metallic")); // fix round 1: brighter gold (ACES 1.2 studio)
            map[gold] = goldF; L("material " + Desc(gold) + "\n   -> " + Desc(goldF));
            L("material " + Desc(navy) + "\n   -> " + Desc(navyF));
            L("material (new) " + Desc(chrome) + "  [gold kept: " + Desc(gold) + "]");
            var tris = File.ReadAllLines(Path.Combine(Application.dataPath, "Prime/Finish20261210/chrome-tris.txt")).Where(x => !x.StartsWith("#") && x.Trim().Length > 0)
                .Select(x => x.Split(' ')).ToDictionary(x => x[0], x => (sub: int.Parse(x[1]), count: int.Parse(x[2]), sel: new HashSet<int>(x.Skip(3).Select(int.Parse))));
            foreach (var p in top.GetComponentsInChildren<SkinnedMeshRenderer>(true).Where(s => s.name.StartsWith("ShoulderPlates_C_", StringComparison.Ordinal)))
            {
                var src = p.sharedMesh; var t = tris[p.name];
                var gt = src.GetTriangles(t.sub);
                if (gt.Length / 3 != t.count) { L("FAIL: " + p.name + " gold triangle count " + gt.Length / 3 + " != export " + t.count); return false; }
                var keep = new List<int>(); var move = new List<int>();
                for (int i = 0; i < gt.Length / 3; i++) (t.sel.Contains(i) ? move : keep).AddRange(new[] { gt[i * 3], gt[i * 3 + 1], gt[i * 3 + 2] });
                var m = UnityEngine.Object.Instantiate(src); m.name = src.name + "_finish20261210";
                m.subMeshCount = src.subMeshCount + 1;
                for (int s = 0; s < src.subMeshCount; s++) m.SetTriangles(s == t.sub ? keep.ToArray() : src.GetTriangles(s), s);
                m.SetTriangles(move.ToArray(), src.subMeshCount);
                string mp = PlateDir + "/" + p.name + "_finish20261210.asset";
                Quarantine(mp);
                AssetDatabase.CreateAsset(m, mp);
                var mats = p.sharedMaterials.ToList(); while (mats.Count < src.subMeshCount) mats.Add(mats.Last()); mats.Add(chrome);
                L("plate " + p.name + ": mesh " + AssetDatabase.GetAssetPath(src) + " -> " + mp + " (vertices identical, " + src.vertexCount + "); gold tris " + gt.Length / 3
                  + " -> " + keep.Count / 3 + " gold + " + move.Count / 3 + " chrome (posed face normal y > 0.2); materials " + string.Join(",", p.sharedMaterials.Select(x => x.name)) + " -> +chrome");
                p.sharedMesh = m; p.sharedMaterials = mats.ToArray();
            }

            // 3 Forearm bars
            var bar = Find("PrimeLightBar");
            var barF = LitFrom(bar, "PrimeLightBar_Finish", Lin(0.003f, 0.0055f, 0.016f), Color.black, 0.15f, 0f); // fix round 1: navy-black, not charcoal (was 0.004, 0.0045, 0.006)
            map[bar] = barF; L("material " + Desc(bar) + "\n   -> " + Desc(barF));
            foreach (var b in top.GetComponentsInChildren<SkinnedMeshRenderer>(true).Where(s => s.name.StartsWith("LightBar_", StringComparison.Ordinal)))
            {
                var src = b.sharedMesh;
                b.sharedMesh = Reshape(b, src, Dir + "/" + b.name + "_finish.asset", (w, n) =>
                {
                    Pca(w, out var c, out var ax, out var ext); var s = new[] { 1.05f, 1.15f, 1f }; // pass 2 (2026-12-11): width 1.35 -> 1.15
                    var w2 = ScaleAxes(w, c, ax, s); Pca(w2, out _, out _, out var ext2);
                    L("  " + b.name + " extents (length x width x depth) " + E(ext) + " -> " + E(ext2) + " m");
                    return (w2, ScaleNormals(n, ax, s));
                });
            }

            // 4 Visor band
            var band = signal.HeadBand as SkinnedMeshRenderer;
            var bandMat = Find("PrimeHeadBand");
            var bandF = LitFrom(null, "PrimeHeadBand_Finish", Lin(0.52f, 0.47f, 0.36f), Lin(0.89f * 0.14f, 0.82f * 0.14f, 0.66f * 0.14f), 0.3f, 0f); // fix round 1 (ACES 1.2 studio)
            map[bandMat] = bandF; L("material " + Desc(bandMat) + "\n   -> " + Desc(bandF));
            if (band != null)
            {
                var src = band.sharedMesh;
                band.sharedMesh = Reshape(band, src, Dir + "/HeadLightBand_finish.asset", (w, n) =>
                {
                    Pca(w, out var c, out var ax, out var ext);
                    var w2 = w.Select(p => new Vector3(p.x, c.y + (p.y - c.y) * 0.84f, p.z)).ToArray();
                    // smooth outward normals: from an axis 0.09 m behind the band centre (body faces -Z, so behind is +Z), flattened vertically
                    var ctr = c + new Vector3(0f, 0f, 0.09f);
                    var n2 = w2.Select(p => { var d = p - ctr; return new Vector3(d.x, 0.3f * d.y, d.z).normalized; }).ToArray();
                    Pca(w2, out _, out _, out var ext2);
                    L("  band extents (PCA) " + E(ext) + " -> " + E(ext2) + " m; height (world y) x0.84; normals replaced (cylindrical)");
                    return (w2, n2);
                });
            }
            else L("WARN: head band is not a SkinnedMeshRenderer: " + (signal.HeadBand == null ? "null" : signal.HeadBand.GetType().Name));

            // 5 Chest lens disc
            var lens = (Renderer)top.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(x => x.name == "ChestLens" && x.GetComponent<MeshFilter>() != null);
            L("signal.ChestLens is " + (signal.ChestLens == null ? "null" : signal.ChestLens.GetType().Name + " " + signal.ChestLens.name) + "; lens disc renderer " + (lens == null ? "missing" : "found"));
            var lensMat = Find("PrimeChestLens");
            var lensF = LitFrom(null, "PrimeChestLens_Finish", Lin(0.52f, 0.49f, 0.40f), Lin(0.89f * 0.2f, 0.83f * 0.2f, 0.69f * 0.2f), 0.3f, 0f); // fix round 1 (ACES 1.2 studio)
            map[lensMat] = lensF; L("material " + Desc(lensMat) + "\n   -> " + Desc(lensF));
            var lensMf = lens != null ? lens.GetComponent<MeshFilter>() : null;
            if (lensMf != null)
            {
                var src = lensMf.sharedMesh;
                lensMf.sharedMesh = Reshape(lens, src, Dir + "/PrimeChestLensDisc_finish.asset", (w, n) =>
                {
                    Pca(w, out var c, out var ax, out var ext); var s = new[] { 0.79f, 0.79f, 1f };
                    var w2 = ScaleAxes(w, c, ax, s); Pca(w2, out _, out _, out var ext2);
                    L("  lens disc extents " + E(ext) + " -> " + E(ext2) + " m");
                    return (w2, n);
                });
            }
            else L("WARN: chest lens has no MeshFilter: " + (lens == null ? "null" : lens.name + " " + lens.GetType().Name));

            // Assign the new materials everywhere on the body.
            foreach (var r in renderers)
            {
                var ms = r.sharedMaterials; bool ch = false;
                for (int i = 0; i < ms.Length; i++) if (ms[i] != null && map.TryGetValue(ms[i], out var nm)) { ms[i] = nm; ch = true; }
                if (ch) { r.sharedMaterials = ms; L("renderer " + r.name + " (" + r.GetType().Name + "): " + string.Join(",", ms.Select(x => x == null ? "null" : x.name))); }
            }
            AssetDatabase.SaveAssets();
            EditorSceneManager.MarkSceneDirty(scene);
            bool saved = EditorSceneManager.SaveScene(scene);
            L("scene " + ScenePath + " saved " + saved);
            return saved;
        }
    }
}
