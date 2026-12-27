FROM php:8.3.38-fpm-alpine@sha256:2034c02a428d1d63db405617ee61a5c2d8562fbecd4b05782c6324c87f2d2939 AS base

RUN apk add --no-cache --virtual .build-deps $PHPIZE_DEPS icu-dev oniguruma-dev \
    && apk add --no-cache icu-libs oniguruma \
    && docker-php-ext-install -j$(nproc) pdo_mysql mbstring intl bcmath opcache \
    && apk del .build-deps

COPY --from=composer:2.9.5@sha256:698d3801b2a622ace460c4743c781282fcbcb733a4cbf8b31c44731e846585e8 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-scripts

COPY . .
COPY docker/php.ini /usr/local/etc/php/conf.d/stadio.ini
COPY docker/entrypoint.sh /usr/local/bin/stadio-entrypoint
RUN chmod +x /usr/local/bin/stadio-entrypoint \
    && php artisan package:discover --ansi \
    && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

USER www-data

EXPOSE 9000

ENTRYPOINT ["/usr/local/bin/stadio-entrypoint"]
CMD ["php-fpm"]
