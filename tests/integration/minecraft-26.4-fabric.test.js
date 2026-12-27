import { test } from 'node:test';
import assert from 'node:assert/strict';
import mineflayer from 'mineflayer';

const host = process.env.MC_INTEGRATION_HOST;
const port = Number(process.env.MC_INTEGRATION_PORT);
const version = process.env.MC_INTEGRATION_VERSION || '26.4';

test('connect, log in, spawn, load a chunk and inspect a block on Fabric', {
    skip: !host || !Number.isInteger(port) || port < 1 || port > 65535
        ? 'Set MC_INTEGRATION_HOST and MC_INTEGRATION_PORT to a live offline-mode Fabric test server.'
        : false,
    timeout: 90000,
}, async () => {
    assert.ok(version === '26.4' || version === '26.4.1', 'MC_INTEGRATION_VERSION must be 26.4 or 26.4.1');
    const protocol = version === '26.4' ? 778 : 779;
    const bot = mineflayer.createBot({
        host,
        port,
        username: process.env.MC_INTEGRATION_USERNAME || 'mindcraft-ci',
        version,
        auth: 'offline',
        logErrors: false,
    });

    try {
        await new Promise((resolve, reject) => {
            let loggedIn = false;
            let spawned = false;
            let loaded = false;
            const finish = () => {
                if (loggedIn && spawned && loaded) resolve();
            };
            const timer = setTimeout(() => reject(new Error('Timed out waiting for login, spawn and the first loaded chunk.')), 75000);
            const fail = (error) => {
                clearTimeout(timer);
                reject(error);
            };
            bot.on('error', fail);
            bot.once('kicked', (reason) => fail(new Error('Kicked: ' + JSON.stringify(reason))));
            bot.once('end', (reason) => fail(new Error('Disconnected: ' + reason)));
            bot.once('login', () => {
                loggedIn = true;
                finish();
            });
            bot.once('spawn', () => {
                spawned = true;
                finish();
            });
            bot.once('playerLoaded', () => {
                loaded = true;
                finish();
            });
        });

        assert.equal(bot.version, version);
        assert.equal(bot.protocolVersion, protocol);
        assert.equal(bot._client.state, 'play');
        assert.ok(bot.world.getColumnAt(bot.entity.position), 'the spawn column must be decoded');
        assert.ok(bot.blockAt(bot.entity.position), 'the spawn position must be readable');
        assert.ok(bot.registry.blocksByName.stone);
    } finally {
        bot.quit();
    }
});
