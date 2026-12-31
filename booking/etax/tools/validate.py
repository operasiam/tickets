#!/usr/bin/env python3
"""validate.py <out dir> <ETDA schema dir (e-tax-invoice-receipt-v2.1)> <verapdf greenfield-apps jar>   needs lxml, saxonche, java, poppler"""
import sys, glob, subprocess, os, re
from lxml import etree
out, schema, jar = sys.argv[1:4]
std = schema + '/ETDA/data/standard/TaxInvoice_'
xsd = etree.XMLSchema(etree.parse(std + 'CrossIndustryInvoice_2p1.xsd'))
bad = 0
sch_doc = etree.parse(std + 'Schematron_2p1.sch')
print('schematron queryBinding', sch_doc.getroot().get('queryBinding'))
NS = {'s': 'http://purl.oclc.org/dsdl/schematron'}
from saxonche import PySaxonProcessor
with PySaxonProcessor(license=False) as p:
    for f in sorted(glob.glob(out + '/*.xml')):
        d = etree.parse(f); ok = xsd.validate(d); bad += not ok
        print(os.path.basename(f), 'XSD', ok, [str(e)[:200] for e in xsd.error_log][:5])
        xp = p.new_xpath_processor(); fired = fails = 0
        for n in sch_doc.findall('.//s:ns', NS): xp.declare_namespace(n.get('prefix'), n.get('uri'))
        xp.set_context(file_name=os.path.abspath(f))
        for r in sch_doc.findall('.//s:rule', NS):   # ETDA's rules are all <report>: a true test is a violation
            c = r.get('context'); c = c if c.startswith('/') else '//' + c
            n = int(str(xp.evaluate_single('count(%s)' % c)))
            for a in r.findall('s:report', NS) if n else []:
                v = xp.evaluate('for $n in (%s) return $n/boolean(%s)' % (c, a.get('test'))); fired += 1
                if v is None: print('  ? not evaluated', a.get('test')[:100]); bad += 1
                elif 'true' in str(v): fails += 1; print('  FAIL', ' '.join(''.join(a.itertext()).split())[:260])
        print('  schematron rules run', fired, 'violations', fails); bad += fails
for f in sorted(glob.glob(out + '/*.pdf')):
    r = subprocess.run(['java', '-cp', jar, 'org.verapdf.apps.GreenfieldCliWrapper', '-f', '3u', '--format', 'text', '-v', f], capture_output=True, text=True)
    print(r.stdout.strip()[:1500], ''); bad += not r.stdout.startswith('PASS')
sys.exit(1 if bad else 0)
