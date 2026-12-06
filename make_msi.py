#!/usr/bin/env python3
"""Builds the Glitch Script Windows installer (.msi) with wixl (apt install wixl).
   python3 make_msi.py                       -> GlitchScript-<ver>.msi   (small: needs Node.js and g++ already installed)
   python3 make_msi.py --node node.exe --zig zig_dir  -> bundles Node and a C++ compiler (Zig) so nothing else is needed
What the installer does: copies Glitch Script to Program Files, adds it to PATH (so `glitch` (or `gs`) works in any terminal),
registers .glsc files (icon, double-click = run, right-click = Edit)."""
import os, sys, uuid, subprocess, argparse, xml.sax.saxutils as X

ap = argparse.ArgumentParser(); ap.add_argument('--node'); ap.add_argument('--zig'); ap.add_argument('--out')
a = ap.parse_args(); here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here)
VER = '2.1.0'; NS = uuid.UUID('6f1c1a9e-3d0b-4c58-9a57-2b7a6f0c4d11')
gid = lambda k: str(uuid.uuid5(NS, k)).upper()
q = lambda s: X.quoteattr(s)

comps = []        # (dir_id, xml)
dirs = {}         # dir_id -> (parent_id, name)
files = 0
hidden_ids = set()      # bundled tools (Node, the compiler) are installed as hidden files

def comp(dir_id, rel, src, extra='', hide=False):
    global files; files += 1; cid = 'c%d' % files
    if hide: hidden_ids.add('f%d' % files)
    comps.append((dir_id, '<Component Id="%s" Guid="%s" Win64="yes"><File Id="f%d" Name=%s Source=%s KeyPath="yes"/>%s</Component>' % (cid, gid(rel), files, q(os.path.basename(rel)), q(src), extra), cid))

def add_tree(dir_id, root, prefix):
    for cur, ds, fs in os.walk(root):
        rel = os.path.relpath(cur, root); did = dir_id
        if rel != '.':
            did = 'd_' + prefix + '_' + rel.replace(os.sep, '_').replace('-', '_').replace('.', '_').replace('+', 'p')
            parent = dir_id if os.path.dirname(rel) == '' else 'd_' + prefix + '_' + os.path.dirname(rel).replace(os.sep, '_').replace('-', '_').replace('.', '_').replace('+', 'p')
            dirs[did] = (parent, os.path.basename(rel))
        for f in sorted(fs): comp(did, prefix + '/' + rel + '/' + f, os.path.join(cur, f), hide=True)

# --- the program itself
for f in ['glitch.js', 'glitch.cmd', 'gs.cmd', 'glitchscript.cmd', 'README.md', 'glitch.ico']: comp('INSTALLDIR', f, f)
dirs['EXDIR'] = ('INSTALLDIR', 'examples'); [comp('EXDIR', 'examples/' + f, 'examples/' + f) for f in sorted(os.listdir('examples'))]
if os.path.isdir('licenses'):
    dirs['LICDIR'] = ('INSTALLDIR', 'licenses'); [comp('LICDIR', 'licenses/' + f, 'licenses/' + f) for f in sorted(os.listdir('licenses'))]
if a.node: comp('INSTALLDIR', 'node.exe', a.node, hide=True)
if a.zig:
    dirs['ZIGDIR'] = ('INSTALLDIR', 'zig'); add_tree('ZIGDIR', a.zig, 'zig')

# --- PATH + the .glsc file type
reg = '''
  <Component Id="PathAndTypes" Guid="%s" Win64="yes">
    <CreateFolder/>
    <RegistryKey Root="HKCR" Key=".glsc"><RegistryValue Type="string" Value="GlitchScript.Program"/><RegistryValue Type="string" Name="PerceivedType" Value="text"/><RegistryValue Type="string" Name="Content Type" Value="text/x-glsc"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program"><RegistryValue Type="string" Value="Glitch Script program"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\DefaultIcon"><RegistryValue Type="string" Value="[INSTALLDIR]glitch.ico"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\shell"><RegistryValue Type="string" Value="open"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\shell\\open"><RegistryValue Type="string" Value="Run Glitch Script program"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\shell\\open\\command"><RegistryValue Type="string" Value="cmd.exe /c &quot;&quot;[INSTALLDIR]glitch.cmd&quot; play &quot;%%1&quot;&quot;"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\shell\\convert"><RegistryValue Type="string" Value="Make .exe"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\shell\\convert\\command"><RegistryValue Type="string" Value="cmd.exe /k &quot;&quot;[INSTALLDIR]glitch.cmd&quot; convert &quot;%%1&quot; exe&quot;"/></RegistryKey>
    <RegistryKey Root="HKCR" Key=".glsc\\OpenWithProgids"><RegistryValue Type="string" Name="GlitchScript.Program" Value=""/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\shell\\edit"><RegistryValue Type="string" Value="Edit"/></RegistryKey>
    <RegistryKey Root="HKCR" Key="GlitchScript.Program\\shell\\edit\\command"><RegistryValue Type="string" Value="notepad.exe &quot;%%1&quot;"/></RegistryKey>
  </Component>''' % gid('pathandtypes')

def dir_xml(did):
    kids = [k for k, (p, n) in dirs.items() if p == did]
    inner = ''.join('<Directory Id="%s" Name=%s>%s</Directory>' % (k, q(dirs[k][1]), dir_xml(k)) for k in kids)
    cs = ''.join(x for d, x, c in comps if d == did)
    return inner + cs + (reg if did == 'INSTALLDIR' else '')

feat = ''.join('<ComponentRef Id="%s"/>' % c for d, x, c in comps) + '<ComponentRef Id="PathAndTypes"/>'
wxs = '''<?xml version="1.0" encoding="utf-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
  <Product Id="%s" Name="Glitch Script" Language="1033" Version="%s" Manufacturer="Glitch Game X" UpgradeCode="%s">
    <Package Description="Glitch Script : C++ in a cyber style that kids can read" Manufacturer="Glitch Game X" InstallerVersion="500" Compressed="yes" InstallScope="perMachine"/>
    <MajorUpgrade DowngradeErrorMessage="A newer Glitch Script is already installed."/>
    <Media Id="1" Cabinet="gpp.cab" EmbedCab="yes"/>
    <Directory Id="TARGETDIR" Name="SourceDir"><Directory Id="ProgramFiles64Folder"><Directory Id="INSTALLDIR" Name="Glitch Script">%s</Directory></Directory></Directory>
    <Feature Id="All" Title="Glitch Script" Level="1">%s</Feature>
  </Product>
</Wix>''' % (gid('product-' + VER), VER, gid('upgrade'), dir_xml('INSTALLDIR'), feat)
open('gs.wxs', 'w', encoding='utf-8').write(wxs)
out = a.out or ('GlitchScript-%s%s.msi' % (VER, '-full' if a.node or a.zig else ''))
r = subprocess.run(['wixl', '-v', '-a', 'x64', '-o', out, 'gs.wxs'], capture_output=True, text=True); print(r.stderr[-800:] or r.stdout[-300:])
if r.returncode: sys.exit(r.returncode)
# PATH: wixl cannot write the Environment table, so add the row ourselves (system PATH, our folder appended, removed again on uninstall)
open('env.idt', 'w', newline='').write('Environment\tName\tValue\tComponent_\r\ns72\tl255\tL255\ts72\r\nEnvironment\tEnvironment\r\nGppPath\t=-*PATH\t[~];[INSTALLDIR]\tPathAndTypes\r\n')
r = subprocess.run(['msibuild', out, '-i', 'env.idt'], capture_output=True, text=True); print(r.stderr[-400:] or 'PATH row added')
if r.returncode: sys.exit(r.returncode)
# hide the bundled tools: set the "hidden" bit (2) on those rows of the File table
if hidden_ids:
    import tempfile, shutil
    d = tempfile.mkdtemp(); subprocess.run(['msidump', '-d', d, out], capture_output=True)
    lines = open(os.path.join(d, 'File.idt'), encoding='utf-8', newline='').read().split('\r\n')
    hdr = lines[:3]; cols = hdr[0].split('\t'); ai = cols.index('Attributes'); n = 0
    for k in range(3, len(lines)):
        f = lines[k].split('\t')
        if f[0] in hidden_ids: f[ai] = str((int(f[ai] or 0)) | 2); lines[k] = '\t'.join(f); n += 1
    open(os.path.join(d, 'File.idt'), 'w', encoding='utf-8', newline='').write('\r\n'.join(lines))
    r = subprocess.run(['msibuild', out, '-i', os.path.join(d, 'File.idt')], capture_output=True, text=True); print(r.stderr[-300:] or 'hid %d bundled files' % n)
    shutil.rmtree(d, ignore_errors=True)
    if r.returncode: sys.exit(r.returncode)
print('built', out, os.path.getsize(out), 'bytes,', files, 'files')
