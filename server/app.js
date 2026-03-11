const express = require('express');
const fs = require('fs');
const morgan = require('morgan');
const path = require('path');

const app = express();
const LOG_FILE = path.join(__dirname, '..', 'logs', 'log.csv');

const existing = fs.existsSync(LOG_FILE) ? fs.readFileSync(LOG_FILE, 'utf8') : '';
if (!existing.startsWith('Agent,')) {
    fs.writeFileSync(LOG_FILE, 'Agent,Time,Method,Resource,Version,Status\n');
}

app.use(morgan('dev'));

app.use((req, res, next) => {
    const agent = (req.headers['user-agent'] || '').replace(/,/g, ' ');
    const time = new Date().toISOString();
    const method = req.method;
    const resource = req.url;
    const version = `HTTP/${req.httpVersion}`;

    res.on('finish', () => {
        const status = res.statusCode;
        const line = `${agent},${time},${method},${resource},${version},${status}\n`;
        console.log(line);
        fs.appendFile(LOG_FILE, line, (err) => {
            if (err) console.error('Failed to write log:', err);
        });
    });

    next();
});

app.get('/', (req, res) => {
    res.status(200).send('ok');
});

app.get('/logs', (req, res) => {
    fs.readFile(LOG_FILE, 'utf8', (err, data) => {
        if (err) return res.status(500).json({ error: 'Could not read log file' });

        const lines = data.trim().split('\n');
        const headers = lines[0].split(',');
        const logs = lines.slice(1).map(line => {
            const values = line.split(',');
            return headers.reduce((obj, header, i) => {
                obj[header] = values[i];
                return obj;
            }, {});
        });

        res.json(logs);
    });
});

module.exports = app;
